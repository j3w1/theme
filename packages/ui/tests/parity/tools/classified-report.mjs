#!/usr/bin/env node
/**
 * Shared read-only parity companion report classifier (A91(2) / A99).
 *
 * Joins one or more hosted parity report directories or ZIP archives
 * (`parity-report.json`, `<component>/summary.json`, optional `allowances.json`)
 * with `<component>-exclusions.json` and classifies every capture under the
 * closed A99 status label set.
 *
 * ONLY "pass" and "raster-only" count as passing. Every other status is listed
 * apart and its count never joins the pass total.
 *
 * Exit 0 only when every raw failure is accounted for in the exclusions
 * manifest, every comparable capture passes, manifest validation succeeds,
 * the unexpected failures list is empty, and no runner-level problems
 * (summary.problems, stale allowances, or unexplained runner failures /
 * non-zero component exits) are present.
 */

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

export const PARITY_STATUSES = Object.freeze([
  "pass",
  "raster-only",
  "permanent",
  "temporary",
  "not comparable",
  "not reachable",
  "no v1.38 reference",
  "offline proof",
  "not compared yet",
]);

export const PASSING_STATUSES = Object.freeze(["pass", "raster-only"]);

export const NON_PASSING_STATUSES = Object.freeze(
  PARITY_STATUSES.filter(status => !PASSING_STATUSES.includes(status)),
);

const CLOSED_STATUS_SET = new Set(PARITY_STATUSES);
const NON_PASSING_SET = new Set(NON_PASSING_STATUSES);

const USAGE = `Usage: node packages/ui/tests/parity/tools/classified-report.mjs \\
  --component <id> \\
  --report <dir-or-zip> [--report <dir-or-zip> ...] \\
  [--exclusions <path>] \\
  [--artifact <ref> ...] \\
  [--json | --markdown] \\
  [--out <path>]`;

/** Pure-Node read-only ZIP reader (stored method 0 and deflate method 8). */
export function readZipFiles(zipPath) {
  const buf = readFileSync(zipPath);
  const minOffset = Math.max(0, buf.length - 65557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error(`Invalid ZIP archive (missing EOCD): ${zipPath}`);
  }
  const entryCount = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  const files = new Map();
  let cursor = cdOffset;
  for (let i = 0; i < entryCount; i++) {
    if (cursor + 46 > buf.length || buf.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error(`Invalid ZIP central directory entry at offset ${cursor} in ${zipPath}`);
    }
    const method = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const rawName = buf.subarray(cursor + 46, cursor + 46 + nameLen).toString("utf8");
    const normName = rawName.replace(/\\/g, "/").replace(/^\/+/, "");
    cursor += 46 + nameLen + extraLen + commentLen;

    if (normName.endsWith("/")) continue;
    if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Invalid ZIP local header for "${normName}" in ${zipPath}`);
    }
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const slice = buf.subarray(dataStart, dataStart + compressedSize);
    let data;
    if (method === 0) {
      data = Buffer.from(slice);
    } else if (method === 8) {
      data = inflateRawSync(slice);
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for "${normName}" in ${zipPath}`);
    }
    files.set(normName, data);
  }
  return files;
}

function findZipEntry(files, candidates) {
  for (const candidate of candidates) {
    if (files.has(candidate)) return { name: candidate, data: files.get(candidate) };
  }
  for (const candidate of candidates) {
    const suffix = `/${candidate}`;
    for (const [name, data] of files.entries()) {
      if (name.endsWith(suffix)) return { name, data };
    }
  }
  return null;
}

function loadReportSource(reportPath, component) {
  const resolved = path.resolve(reportPath);
  if (!existsSync(resolved)) {
    throw new Error(`Report path does not exist: ${resolved}`);
  }
  const st = statSync(resolved);
  if (st.isFile() && resolved.toLowerCase().endsWith(".zip")) {
    const files = readZipFiles(resolved);
    const reportEntry = findZipEntry(files, ["parity-report.json"]);
    const reportMeta = reportEntry ? JSON.parse(reportEntry.data.toString("utf8")) : null;
    const compMeta = reportMeta?.components?.find(c => c.component === component);
    const summaryCandidates = [
      ...(compMeta?.summaryPath ? [compMeta.summaryPath.replace(/\\/g, "/")] : []),
      `${component}/summary.json`,
      "summary.json",
    ];
    const summaryEntry = findZipEntry(files, summaryCandidates);
    if (!summaryEntry) {
      throw new Error(`No ${component}/summary.json found inside ZIP: ${resolved}`);
    }
    const allowancesEntry = findZipEntry(files, ["allowances.json"]);
    return {
      source: resolved,
      kind: "zip",
      reportMeta,
      summary: JSON.parse(summaryEntry.data.toString("utf8")),
      allowances: allowancesEntry ? JSON.parse(allowancesEntry.data.toString("utf8")) : null,
    };
  }
  if (!st.isDirectory()) {
    throw new Error(`Report path must be a directory or .zip archive: ${resolved}`);
  }
  const metaPath = path.join(resolved, "parity-report.json");
  const reportMeta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, "utf8")) : null;
  const compMeta = reportMeta?.components?.find(c => c.component === component);
  const summaryCandidates = [
    ...(compMeta?.summaryPath ? [path.join(resolved, compMeta.summaryPath)] : []),
    path.join(resolved, component, "summary.json"),
    path.join(resolved, "summary.json"),
  ];
  const summaryPath = summaryCandidates.find(candidate => existsSync(candidate));
  if (!summaryPath) {
    throw new Error(`No ${component}/summary.json found inside directory: ${resolved}`);
  }
  const allowancesPath = path.join(resolved, "allowances.json");
  return {
    source: resolved,
    kind: "dir",
    reportMeta,
    summary: JSON.parse(readFileSync(summaryPath, "utf8")),
    allowances: existsSync(allowancesPath) ? JSON.parse(readFileSync(allowancesPath, "utf8")) : null,
  };
}

export function captureKey(capture) {
  const p = capture?.profile ?? {};
  return `${capture?.state ?? "?"}@w${p.width}${p.touch ? "-touch" : ""}-dpr${p.dpr}-s${p.scale}`;
}

function matchesScope(capture, scope) {
  if (!scope || typeof scope !== "object") return false;
  const p = capture?.profile ?? {};
  if (Array.isArray(scope.states) && !scope.states.includes(capture.state)) return false;
  if (Array.isArray(scope.widths) && !scope.widths.includes(p.width)) return false;
  if (Array.isArray(scope.dprs) && !scope.dprs.includes(p.dpr)) return false;
  if (Array.isArray(scope.scales) && !scope.scales.includes(p.scale)) return false;
  if (Array.isArray(scope.touch) && !scope.touch.includes(Boolean(p.touch))) return false;
  return true;
}

/** Why a capture the tool reports as not applicable (A191) is not one, or null. */
function notApplicableProblem(capture) {
  const limit = capture.notApplicable;
  if (capture.status !== "not applicable" || !limit) return "status and notApplicable disagree";
  if (!["touch", "fine"].includes(limit.only) || !/\bA\d+/.test(String(limit.ruling ?? ""))) return "needs only (touch or fine) and its Analyst ruling";
  if ((capture.profile?.touch ? "touch" : "fine") === limit.only) return "names a profile its state applies to";
  if (capture.pass === true || capture.rasterOnly === true || capture.notComparable || capture.facts || capture.error || capture.differences?.length || capture.pixels?.changed) return "carries a comparison result";
  return null;
}

function validateExclusionsManifest(manifest, component) {
  const errors = [];
  if (!manifest || typeof manifest !== "object") {
    return ["Exclusions manifest must be a JSON object."];
  }
  if (manifest.component !== undefined && manifest.component !== component) {
    errors.push(`Manifest component "${manifest.component}" does not match --component "${component}".`);
  }
  if (manifest.countedAsPassing !== undefined && manifest.countedAsPassing !== 0 && manifest.countedAsPassing !== false) {
    errors.push(`Manifest countedAsPassing must be 0 or false (got ${JSON.stringify(manifest.countedAsPassing)}).`);
  }
  if (!Array.isArray(manifest.groups)) {
    errors.push("Manifest must contain a groups array.");
    return errors;
  }
  const seenIds = new Set();
  for (let i = 0; i < manifest.groups.length; i++) {
    const g = manifest.groups[i];
    const label = g?.id ? `group "${g.id}"` : `groups[${i}]`;
    if (!g || typeof g !== "object") {
      errors.push(`${label} must be an object.`);
      continue;
    }
    if (typeof g.id !== "string" || !g.id.trim()) {
      errors.push(`${label} must have a non-empty string id.`);
    } else if (seenIds.has(g.id)) {
      errors.push(`Duplicate exclusion group id "${g.id}".`);
    } else {
      seenIds.add(g.id);
    }
    if (!CLOSED_STATUS_SET.has(g.status)) {
      errors.push(`${label} has unknown status "${g.status}" (allowed: ${PARITY_STATUSES.join(", ")}).`);
    } else if (!NON_PASSING_SET.has(g.status)) {
      errors.push(`${label} uses passing status "${g.status}"; exclusions may never count as passing.`);
    }
    if (g.countedAsPassing === true) {
      errors.push(`${label} sets countedAsPassing=true; exclusions may never count as passing.`);
    }
    if (typeof g.ruling !== "string" || !g.ruling.trim()) {
      errors.push(`${label} must name its ruling.`);
    }
    if (g.status === "temporary") {
      if (!Number.isInteger(g.removalTrigger) || g.removalTrigger <= 0) {
        errors.push(`${label} has status "temporary" without a positive integer removalTrigger issue number.`);
      }
    }
    if (g.status !== "not compared yet" && (!g.scope || typeof g.scope !== "object")) {
      errors.push(`${label} must define a scope object.`);
    }
  }
  return errors;
}

function buildAllowanceIndex(loadedReports, component) {
  const byRuling = new Map();
  const entries = [];
  for (const rep of loadedReports) {
    for (const entry of rep.allowances?.entries ?? []) {
      if (entry.component !== component) continue;
      entries.push(entry);
      for (const key of [entry.rulingText, entry.ruling]) {
        if (typeof key === "string" && key.trim()) {
          const list = byRuling.get(key.trim()) ?? [];
          list.push(entry);
          byRuling.set(key.trim(), list);
        }
      }
    }
  }
  return { byRuling, entries };
}

function resolveAllowedStatus(capture, allowanceIndex) {
  const triggers = new Set();
  let sawPermanent = false;
  const unresolved = [];

  for (const item of capture.allowed ?? []) {
    if (item.removalTrigger === "permanent") {
      sawPermanent = true;
      continue;
    }
    if (Number.isInteger(item.removalTrigger) && item.removalTrigger > 0) {
      triggers.add(item.removalTrigger);
      continue;
    }
    const ruling = typeof item.ruling === "string" ? item.ruling.trim() : "";
    const candidates = ruling ? (allowanceIndex.byRuling.get(ruling) ?? []) : [];
    const matched = candidates.filter(entry => !entry.scope || matchesScope(capture, entry.scope));
    const pool = matched.length ? matched : candidates;
    if (!pool.length) {
      unresolved.push(ruling || "unnamed allowance");
      continue;
    }
    for (const entry of pool) {
      if (entry.removalTrigger === "permanent") {
        sawPermanent = true;
      } else if (Number.isInteger(entry.removalTrigger) && entry.removalTrigger > 0) {
        triggers.add(entry.removalTrigger);
      } else {
        unresolved.push(entry.id ?? ruling);
      }
    }
  }

  if (unresolved.length > 0) {
    return { status: null, triggers: [], unresolved };
  }
  if (triggers.size > 0) {
    return { status: "temporary", triggers: [...triggers].sort((a, b) => a - b), unresolved: [] };
  }
  if (sawPermanent) {
    return { status: "permanent", triggers: [], unresolved: [] };
  }
  return { status: null, triggers: [], unresolved: ["no allowance metadata"] };
}

export function classifyParityReports({
  component,
  reports,
  exclusionsPath = null,
  artifacts = [],
}) {
  if (!component || typeof component !== "string") {
    throw new Error("--component <id> is required.");
  }
  if (!Array.isArray(reports) || reports.length === 0) {
    throw new Error("At least one --report <dir-or-zip> is required.");
  }

  const loaded = reports.map(r => loadReportSource(r, component));
  const manifestErrors = [];
  let manifest = { component, groups: [] };

  if (exclusionsPath) {
    const resolvedExcl = path.resolve(exclusionsPath);
    if (!existsSync(resolvedExcl)) {
      manifestErrors.push(`Exclusions manifest does not exist: ${resolvedExcl}`);
    } else {
      manifest = JSON.parse(readFileSync(resolvedExcl, "utf8"));
      manifestErrors.push(...validateExclusionsManifest(manifest, component));
    }
  }

  const allowanceIndex = buildAllowanceIndex(loaded, component);
  const statusCounts = Object.fromEntries(PARITY_STATUSES.map(status => [status, 0]));
  const seenKeys = new Map();
  const unexpectedFailures = [];
  const comparableFailures = [];
  const runnerProblems = [];
  const temporaryTriggers = new Set();
  const excludedBuckets = new Map();
  const comparableBuckets = new Map();
  const reportSummaries = [];
  let totalCaptures = 0;
  let rawPasses = 0;
  let rawFailures = 0;
  let notApplicable = 0;

  const bumpBucket = (map, key, meta) => {
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      return existing;
    }
    const created = { ...meta, count: 1 };
    map.set(key, created);
    return created;
  };

  const groups = Array.isArray(manifest.groups) ? manifest.groups : [];
  const matchedGroupIds = new Set();

  for (const rep of loaded) {
    const compMeta = rep.reportMeta?.components?.find(c => c.component === component) ?? null;
    const repRunnerProblems = [];
    const addRunnerProblem = (kind, message) => {
      const entry = { source: rep.source, kind, message };
      repRunnerProblems.push(entry);
      runnerProblems.push(entry);
    };

    let hasSummaryProblems = false;
    if (rep.summary?.problems !== undefined) {
      if (!Array.isArray(rep.summary.problems)) {
        hasSummaryProblems = true;
        addRunnerProblem("invalid-summary", `Report ${rep.source} has non-array summary.problems.`);
      } else {
        for (const rawProblem of rep.summary.problems) {
          const message = String(rawProblem).trim() || "(empty runner problem)";
          hasSummaryProblems = true;
          const kind = /^Stale allow-list entry:/i.test(message) ? "stale-allowance" : "summary-problem";
          addRunnerProblem(kind, message);
        }
      }
    }

    const allowMeta = rep.reportMeta?.allowances;
    if (allowMeta && allowMeta.skipped !== true && allowMeta.ok === false) {
      addRunnerProblem(
        "allowances-report",
        `Hosted allowances gate failed (exit ${allowMeta.exitCode ?? "unknown"}, schemaErrors: ${allowMeta.schemaErrors ?? 0}, commentOnlyErrors: ${allowMeta.commentOnlyErrors ?? 0}, evidenceErrors: ${allowMeta.evidenceErrors ?? 0}, nonOpenProblems: ${allowMeta.nonOpenProblems ?? 0}).`,
      );
    }

    const captures = rep.summary?.captures;
    let repRawCaptureFailures = 0;
    if (!Array.isArray(captures)) {
      manifestErrors.push(`Report ${rep.source} has no captures array for ${component}.`);
    } else {
      for (const capture of captures) {
        totalCaptures += 1;
        const key = captureKey(capture);
        if (seenKeys.has(key)) {
          manifestErrors.push(`Duplicate capture "${key}" across reports (${seenKeys.get(key)} and ${rep.source}).`);
          continue;
        }
        seenKeys.set(key, rep.source);

        // 0. Profiles the state does not apply to (A191): their own count, neither a pass nor an exclusion.
        if (capture.status === "not applicable" || capture.notApplicable) {
          const problem = notApplicableProblem(capture);
          if (problem) manifestErrors.push(`Capture "${key}" is reported as not applicable but ${problem}.`);
          else notApplicable += 1;
          continue;
        }

        // 1. Tool-reported notComparable (A32.4 / A25.3(b))
        if (capture.notComparable) {
          rawFailures += 1;
          const ncGroups = groups.filter(g => g.status === "not comparable" && g.scope && matchesScope(capture, g.scope));
          const g = ncGroups[0] ?? null;
          if (g) matchedGroupIds.add(g.id);
          statusCounts["not comparable"] += 1;
          const ruling = g?.ruling ?? "A32.4 / A25.3(b)";
          const bucketKey = `not comparable|${ruling}|${g?.id ?? "tool-not-comparable"}`;
          bumpBucket(excludedBuckets, bucketKey, {
            id: g?.id ?? "tool-not-comparable",
            status: "not comparable",
            ruling,
            removalTrigger: g?.removalTrigger ?? null,
            reason: g?.reason ?? capture.notComparable.reason ?? "not comparable",
          });
          continue;
        }

        // 2. Comparable passing capture in summary.json
        if (capture.pass === true) {
          rawPasses += 1;
          const allowedList = Array.isArray(capture.allowed) ? capture.allowed : [];
          if (allowedList.length > 0) {
            const resolved = resolveAllowedStatus(capture, allowanceIndex);
            if (!resolved.status) {
              comparableFailures.push({
                key,
                reason: `Could not resolve permanent/temporary trigger for allowed capture: ${resolved.unresolved.join(", ")}`,
              });
              unexpectedFailures.push({
                key,
                status: capture.status ?? "pass",
                reason: `Unresolved allowance trigger (${resolved.unresolved.join(", ")})`,
              });
              continue;
            }
            statusCounts[resolved.status] += 1;
            for (const t of resolved.triggers) temporaryTriggers.add(t);
            const rulings = [...new Set(allowedList.map(a => a.ruling).filter(Boolean))].join("; ");
            const triggerSuffix = resolved.triggers.length ? resolved.triggers.map(t => `#${t}`).join(",") : "";
            const bucketKey = `${resolved.status}|${triggerSuffix}|${rulings}`;
            bumpBucket(comparableBuckets, bucketKey, {
              status: resolved.status,
              triggers: resolved.triggers,
              ruling: rulings || "(allowance)",
            });
          } else if (capture.rasterOnly === true) {
            statusCounts["raster-only"] += 1;
          } else {
            statusCounts.pass += 1;
          }
          continue;
        }

        // 3. Raw failure: must match exactly one non-passing manifest group
        rawFailures += 1;
        repRawCaptureFailures += 1;
        const matches = groups.filter(g => g.scope && matchesScope(capture, g.scope));
        if (matches.length === 0) {
          const entry = {
            key,
            state: capture.state,
            profile: capture.profile,
            status: capture.status ?? "FAIL",
            error: capture.error ?? null,
            unexpectedCount: Array.isArray(capture.unexpected) ? capture.unexpected.length : 0,
          };
          comparableFailures.push(entry);
          unexpectedFailures.push(entry);
          continue;
        }
        if (matches.length > 1) {
          manifestErrors.push(
            `Capture "${key}" matches multiple exclusion groups: ${matches.map(m => m.id).join(", ")}.`,
          );
          continue;
        }
        const group = matches[0];
        matchedGroupIds.add(group.id);
        if (CLOSED_STATUS_SET.has(group.status)) {
          statusCounts[group.status] += 1;
        }
        if (group.status === "temporary" && Number.isInteger(group.removalTrigger)) {
          temporaryTriggers.add(group.removalTrigger);
        }
        const bucketKey = `${group.status}|${group.ruling}|${group.id}`;
        bumpBucket(excludedBuckets, bucketKey, {
          id: group.id,
          status: group.status,
          ruling: group.ruling,
          removalTrigger: group.removalTrigger ?? null,
          proofMode: group.proofMode ?? null,
          script: group.script ?? null,
          record: group.record ?? null,
          reason: group.reason ?? null,
        });
      }
    }

    const summaryPass = typeof rep.summary?.pass === "boolean" ? rep.summary.pass : null;
    const componentPass = typeof compMeta?.pass === "boolean" ? compMeta.pass : null;
    const componentExitCode = Number.isInteger(compMeta?.exitCode) ? compMeta.exitCode : null;

    if (
      Number.isInteger(rep.summary?.shiftedCompares?.failed)
      && rep.summary.shiftedCompares.failed > 0
      && repRawCaptureFailures === 0
    ) {
      addRunnerProblem(
        "runner-verdict",
        `Report shiftedCompares reports ${rep.summary.shiftedCompares.failed} failed shift compare(s) with 0 raw capture failures.`,
      );
    }

    if (componentExitCode !== null && componentExitCode !== 0) {
      if (summaryPass === true) {
        addRunnerProblem(
          "component-exit",
          `Component "${component}" exited ${componentExitCode} even though summary.pass is true.`,
        );
      } else if (componentExitCode !== 1) {
        addRunnerProblem(
          "component-exit",
          `Component "${component}" exited with unexpected code ${componentExitCode} (expected 0, or 1 for capture/problem failure).`,
        );
      } else if (repRawCaptureFailures === 0 && !hasSummaryProblems) {
        addRunnerProblem(
          "component-exit",
          `Component "${component}" exited ${componentExitCode} with 0 raw capture failures and no summary.problems.`,
        );
      }
    }

    if (summaryPass === false && repRawCaptureFailures === 0 && !hasSummaryProblems) {
      addRunnerProblem(
        "runner-verdict",
        "Report summary.pass is false with 0 raw capture failures and no summary.problems.",
      );
    }

    if (
      componentPass === false
      && repRawCaptureFailures === 0
      && !hasSummaryProblems
      && summaryPass !== false
      && !(componentExitCode !== null && componentExitCode !== 0)
    ) {
      addRunnerProblem(
        "runner-verdict",
        `parity-report.json reports component "${component}" pass=false with 0 raw capture failures.`,
      );
    }

    reportSummaries.push({
      source: rep.source,
      kind: rep.kind,
      scales: rep.reportMeta?.scales ?? null,
      captures: Array.isArray(captures) ? captures.length : 0,
      summaryPass,
      componentPass,
      componentExitCode,
      runnerProblems: repRunnerProblems.length,
    });
  }

  // 4. Unexecuted "not compared yet" groups declared in the manifest (A88 / A95 / A97 / A99)
  for (const group of groups) {
    if (group.status !== "not compared yet" || matchedGroupIds.has(group.id)) continue;
    const count = Number.isInteger(group.count) && group.count > 0 ? group.count : 0;
    if (count > 0) {
      statusCounts["not compared yet"] += count;
      excludedBuckets.set(`not compared yet|${group.ruling}|${group.id}`, {
        id: group.id,
        status: "not compared yet",
        ruling: group.ruling,
        removalTrigger: group.removalTrigger ?? null,
        reason: group.reason ?? null,
        count,
      });
    }
  }

  const passingCount = statusCounts.pass + statusCounts["raster-only"];
  const comparableTotal = statusCounts.pass + statusCounts["raster-only"] + statusCounts.permanent + statusCounts.temporary + comparableFailures.length;
  const nonPassingTotal = NON_PASSING_STATUSES.reduce((sum, s) => sum + statusCounts[s], 0);
  const ok = totalCaptures > 0
    && unexpectedFailures.length === 0
    && comparableFailures.length === 0
    && manifestErrors.length === 0
    && runnerProblems.length === 0;

  return {
    schemaVersion: 1,
    component,
    ok,
    closedStatuses: [...PARITY_STATUSES],
    passingStatuses: [...PASSING_STATUSES],
    artifacts: [...artifacts],
    reports: reportSummaries,
    exclusionsPath: exclusionsPath ? path.resolve(exclusionsPath) : null,
    totalCaptures,
    rawPasses,
    rawFailures,
    notApplicable,
    passingCount,
    nonPassingTotal,
    statusCounts,
    comparable: {
      total: comparableTotal,
      passed: passingCount,
      exactPass: statusCounts.pass,
      rasterOnly: statusCounts["raster-only"],
      allowedPermanent: statusCounts.permanent,
      allowedTemporary: statusCounts.temporary,
      failed: comparableFailures.length,
    },
    comparableAllowances: [...comparableBuckets.values()],
    excludedGroups: [...excludedBuckets.values()],
    temporaryTriggers: [...temporaryTriggers].sort((a, b) => a - b),
    unexpectedFailures,
    runnerProblems,
    manifestErrors,
  };
}

function formatStatusLabel(status, triggers) {
  if (status === "temporary" && Array.isArray(triggers) && triggers.length > 0) {
    return `temporary (${triggers.map(t => `#${t}`).join(", ")})`;
  }
  return status;
}

export function formatMarkdownReport(result) {
  const lines = [];
  lines.push(`# Classified Parity Companion Report: \`${result.component}\``);
  lines.push("");
  lines.push(`- **Verdict:** ${result.ok ? "PASS (exit 0)" : "FAIL (exit 1)"}`);
  lines.push(`- **Captures inspected:** ${result.totalCaptures} (raw passes: ${result.rawPasses}, raw failures: ${result.rawFailures})`);
  lines.push(`- **Passing total (ONLY \`pass\` + \`raster-only\`):** ${result.passingCount} (\`pass\`: ${result.statusCounts.pass}, \`raster-only\`: ${result.statusCounts["raster-only"]})`);
  lines.push(`- **Listed apart (never counted as passing):** ${result.nonPassingTotal}`);
  if (result.notApplicable) lines.push(`- **Not applicable (other pointer type, A191; never captured):** ${result.notApplicable}`);
  if ((result.runnerProblems?.length ?? 0) > 0) {
    lines.push(`- **Runner problems:** ${result.runnerProblems.length}`);
  }
  if (result.exclusionsPath) {
    lines.push(`- **Exclusions manifest:** \`${result.exclusionsPath}\``);
  }
  if (result.artifacts.length > 0) {
    lines.push("- **Hosted artifacts:**");
    for (const ref of result.artifacts) {
      lines.push(`  - ${ref}`);
    }
  }
  lines.push("- **Report inputs:**");
  for (const rep of result.reports) {
    const scaleNote = rep.scales ? ` (scales ${rep.scales.join(",")})` : "";
    const exitNote = rep.componentExitCode !== null && rep.componentExitCode !== undefined
      ? `, exit ${rep.componentExitCode}`
      : "";
    const probNote = rep.runnerProblems
      ? `, ${rep.runnerProblems} runner problem${rep.runnerProblems === 1 ? "" : "s"}`
      : "";
    lines.push(`  - \`${rep.source}\` [${rep.kind}, ${rep.captures} captures${scaleNote}${exitNote}${probNote}]`);
  }
  lines.push("");

  lines.push("## Comparable captures");
  lines.push("");
  lines.push("| Category | Count | Counts as passing |");
  lines.push("| --- | ---: | --- |");
  lines.push(`| \`pass\` | ${result.comparable.exactPass} | yes |`);
  lines.push(`| \`raster-only\` | ${result.comparable.rasterOnly} | yes |`);
  lines.push(`| \`permanent\` | ${result.comparable.allowedPermanent} | no (listed apart) |`);
  const tempLabel = result.temporaryTriggers.length
    ? `\`temporary (${result.temporaryTriggers.map(t => `#${t}`).join(", ")})\``
    : "`temporary`";
  lines.push(`| ${tempLabel} | ${result.comparable.allowedTemporary} | no (listed apart) |`);
  lines.push(`| comparable fails | ${result.comparable.failed} | no |`);
  lines.push(`| **Total comparable** | **${result.comparable.total}** | **Passing total: ${result.passingCount}** |`);
  lines.push("");

  if (result.comparableAllowances.length > 0) {
    lines.push("### Comparable allowances (listed apart from passing total)");
    lines.push("");
    for (const bucket of result.comparableAllowances) {
      const label = formatStatusLabel(bucket.status, bucket.triggers);
      lines.push(`- **${label}** (${bucket.count}): ${bucket.ruling}`);
    }
    lines.push("");
  }

  lines.push("## Excluded / non-matrix-comparable captures (listed apart, never counted as passing)");
  lines.push("");
  if (result.excludedGroups.length === 0) {
    lines.push("None.");
  } else {
    lines.push("| Status | Count | Ruling | Trigger | Group |");
    lines.push("| --- | ---: | --- | --- | --- |");
    for (const g of result.excludedGroups) {
      const statusCell = g.status === "temporary" && g.removalTrigger
        ? `temporary (#${g.removalTrigger})`
        : g.status;
      const triggerCell = g.removalTrigger ? `#${g.removalTrigger}` : "—";
      lines.push(`| \`${statusCell}\` | ${g.count} | ${g.ruling} | ${triggerCell} | \`${g.id}\` |`);
    }
  }
  lines.push("");

  lines.push("## Closed A99 status summary");
  lines.push("");
  lines.push("| Status | Count | Counts as passing |");
  lines.push("| --- | ---: | --- |");
  for (const status of PARITY_STATUSES) {
    const label = status === "temporary" && result.temporaryTriggers.length
      ? `temporary (${result.temporaryTriggers.map(t => `#${t}`).join(", ")})`
      : status;
    const isPassing = PASSING_STATUSES.includes(status) ? "yes" : "no";
    lines.push(`| \`${label}\` | ${result.statusCounts[status]} | ${isPassing} |`);
  }
  lines.push("");

  lines.push(`## Unexpected failures (${result.unexpectedFailures.length})`);
  lines.push("");
  if (result.unexpectedFailures.length === 0) {
    lines.push("None.");
  } else {
    for (const fail of result.unexpectedFailures) {
      lines.push(`- \`${fail.key}\`: ${fail.error ?? fail.reason ?? fail.status}`);
    }
  }
  lines.push("");

  const runnerProblems = result.runnerProblems ?? [];
  lines.push(`## Runner problems (${runnerProblems.length})`);
  lines.push("");
  if (runnerProblems.length === 0) {
    lines.push("None.");
  } else {
    for (const prob of runnerProblems) {
      lines.push(`- \`${prob.kind}\`: ${prob.message} (\`${prob.source}\`)`);
    }
  }
  lines.push("");

  if (result.manifestErrors.length > 0) {
    lines.push(`## Manifest / input errors (${result.manifestErrors.length})`);
    lines.push("");
    for (const err of result.manifestErrors) {
      lines.push(`- ${err}`);
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

export function parseCliArgs(argv) {
  const opts = {
    component: null,
    reports: [],
    exclusionsPath: null,
    artifacts: [],
    json: false,
    out: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const nextVal = () => {
      if (i + 1 >= argv.length) throw new Error(`${arg} requires a value.\n${USAGE}`);
      return argv[++i];
    };
    if (arg === "--component" || arg === "-c") opts.component = nextVal();
    else if (arg === "--report" || arg === "-r") opts.reports.push(nextVal());
    else if (arg === "--exclusions" || arg === "-e") opts.exclusionsPath = nextVal();
    else if (arg === "--artifact" || arg === "-a") opts.artifacts.push(nextVal());
    else if (arg === "--json") opts.json = true;
    else if (arg === "--markdown") opts.json = false;
    else if (arg === "--out" || arg === "-o") opts.out = nextVal();
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      process.exit(0);
    } else if (!arg.startsWith("-")) {
      opts.reports.push(arg);
    } else {
      throw new Error(`Unknown option: ${arg}\n${USAGE}`);
    }
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    const result = classifyParityReports(opts);
    const output = opts.json ? `${JSON.stringify(result, null, 2)}\n` : formatMarkdownReport(result);
    if (opts.out) {
      const outPath = path.resolve(opts.out);
      mkdirSync(path.dirname(outPath), { recursive: true });
      writeFileSync(outPath, output, "utf8");
    } else {
      process.stdout.write(output);
    }
    process.exit(result.ok ? 0 : 1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
