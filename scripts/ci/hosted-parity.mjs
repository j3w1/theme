#!/usr/bin/env node
// Hosted v1.38 parity matrix runner for .github/workflows/parity.yml (#408).
// Node built-ins only so the workflow can copy this file to $RUNNER_TEMP and
// run it against an older target ref (such as v5 c207ef6a) that predates it.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";
export const ALLOWED_SCALES = ["0.8", "1", "1.15", "1.3", "2"];
export const DEFAULT_WIDTHS = "1440,1280,1024,412";
export const DEFAULT_DPRS = "1,1.25,1.5,2";
const MAX_REDIRECTS = 5;

function realish(target) {
  let current = path.resolve(target);
  const rest = [];
  while (!existsSync(current)) {
    rest.unshift(path.basename(current));
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.join(realpathSync(current), ...rest);
}

function inside(child, parent) {
  const rel = path.relative(parent, child);
  return !(rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel));
}

export function assertSafeDirs({ repoDir = process.cwd(), outDir, refDir }) {
  if (!outDir || !refDir) throw new Error("PARITY_OUT and PARITY_REF_DIR must both be set.");
  const repo = realish(repoDir);
  const out = realish(outDir);
  const ref = realish(refDir);
  if (inside(out, repo)) throw new Error(`PARITY_OUT (${out}) must be outside the repository (${repo}).`);
  if (inside(ref, repo)) throw new Error(`PARITY_REF_DIR (${ref}) must be outside the repository (${repo}).`);
  if (inside(ref, out) || inside(out, ref)) {
    throw new Error(`PARITY_REF_DIR (${ref}) and PARITY_OUT (${out}) must be disjoint so the v1.38 reference is never uploaded as an artifact.`);
  }
  return { repo, out, ref };
}

function hasParityFile(repoDir, id) {
  const file = path.join(repoDir, "packages/ui/tests/parity", `${id}.mjs`);
  return existsSync(file) && statSync(file).isFile();
}

export function parseComponents(raw, { repoDir = process.cwd() } = {}) {
  const items = String(raw ?? "")
    .split(/[\s,]+/)
    .map(item => item.trim())
    .filter(Boolean);
  const unique = [];
  const seen = new Set();
  for (const id of items) {
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`Component id "${id}" is not kebab-case.`);
    if (!hasParityFile(repoDir, id)) {
      throw new Error(`Component "${id}" has no parity description at packages/ui/tests/parity/${id}.mjs.`);
    }
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

export function resolveChangedComponents(changedPaths, { repoDir = process.cwd() } = {}) {
  const found = new Set();
  for (const rel of changedPaths ?? []) {
    const normalized = String(rel).replace(/\\/g, "/");
    let candidate = null;
    const parityMatch = /^packages\/ui\/tests\/parity\/([a-z0-9-]+)\.mjs$/.exec(normalized);
    if (parityMatch) candidate = parityMatch[1];
    const compMatch = /^packages\/ui\/src\/components\/(J3[A-Za-z0-9]+)\.vue$/.exec(normalized);
    if (compMatch) candidate = compMatch[1].toLowerCase();
    const cssMatch = /^packages\/ui\/src\/styles\/components\/([a-z0-9-]+)\.css$/.exec(normalized);
    if (cssMatch) candidate = cssMatch[1];
    const browserMatch = /^packages\/ui\/tests\/browser\/parity-([a-z0-9-]+)\.ts$/.exec(normalized);
    if (browserMatch) candidate = `j3${browserMatch[1].replace(/-/g, "")}`;
    if (candidate && hasParityFile(repoDir, candidate)) found.add(candidate);
  }
  return [...found].sort();
}

export function changedPathsAgainstBase(repoDir = process.cwd(), baseRef = "origin/v5") {
  for (const candidate of [baseRef, "v5"]) {
    try {
      const base = execFileSync("git", ["merge-base", candidate, "HEAD"], { cwd: repoDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      if (!base) continue;
      const out = execFileSync("git", ["diff", "--name-only", "--no-renames", base, "HEAD", "--"], { cwd: repoDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      return out.split(/\r?\n/).filter(Boolean);
    } catch {
      continue;
    }
  }
  return [];
}

export function parseScales(raw) {
  const text = String(raw ?? "").trim();
  const items = (text || "0.8,1,2").split(/[\s,]+/).map(item => item.trim()).filter(Boolean);
  const unique = [];
  const seen = new Set();
  for (const item of items) {
    if (!ALLOWED_SCALES.includes(item)) {
      throw new Error(`Unsupported scale "${item}". Allowed scales: ${ALLOWED_SCALES.join(", ")}.`);
    }
    if (!seen.has(item)) {
      seen.add(item);
      unique.push(item);
    }
  }
  if (!unique.length) throw new Error("At least one scale is required.");
  return unique;
}

export function parseStates(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const items = text.split(/[\s,]+/).map(item => item.trim()).filter(Boolean);
  const unique = [];
  const seen = new Set();
  for (const item of items) {
    if (!/^[A-Za-z0-9_.-]+$/.test(item)) throw new Error(`Invalid state name "${item}".`);
    if (!seen.has(item)) {
      seen.add(item);
      unique.push(item);
    }
  }
  return unique.length ? unique : null;
}

function acceptHeaderFor(urlObj) {
  if (urlObj.hostname === "api.github.com" && /\/releases\/assets\/\d+$/.test(urlObj.pathname)) {
    return "application/octet-stream";
  }
  if (urlObj.hostname === "api.github.com" && /\/repos\/[^/]+\/[^/]+\/contents\//.test(urlObj.pathname)) {
    return "application/vnd.github.raw+json";
  }
  return "application/octet-stream, text/html;q=0.9";
}

export async function fetchReference({
  url,
  token,
  refDir,
  expectedSha256 = REFERENCE_SHA256,
  fetchImpl = fetch,
}) {
  const trimmedUrl = String(url ?? "").trim();
  const trimmedToken = String(token ?? "").trim();
  if (!trimmedUrl) {
    throw new Error("Missing repository variable V138_REFERENCE_URL. Configure vars.V138_REFERENCE_URL pointing to the private v1.38 reference asset.");
  }
  if (!trimmedToken) {
    throw new Error("Missing repository secret V138_REFERENCE_TOKEN. Configure secrets.V138_REFERENCE_TOKEN with read-only access to the private v1.38 reference asset.");
  }
  let currentUrl;
  try {
    currentUrl = new URL(trimmedUrl);
  } catch {
    throw new Error("V138_REFERENCE_URL is not a valid URL.");
  }
  if (currentUrl.protocol !== "https:") {
    throw new Error(`V138_REFERENCE_URL must use https: (got ${currentUrl.protocol}).`);
  }

  const initialOrigin = currentUrl.origin;
  let response = null;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const headers = {
      Accept: acceptHeaderFor(currentUrl),
      "User-Agent": "j3w1-theme-hosted-parity",
    };
    if (currentUrl.origin === initialOrigin) {
      headers.Authorization = `Bearer ${trimmedToken}`;
    }
    response = await fetchImpl(currentUrl.href, { method: "GET", headers, redirect: "manual" });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      if (hop === MAX_REDIRECTS) {
        throw new Error(`Too many redirects (${MAX_REDIRECTS}) while fetching v1.38 reference.`);
      }
      const location = response.headers?.get?.("location");
      if (!location) throw new Error(`Redirect response ${response.status} missing Location header while fetching v1.38 reference.`);
      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.protocol !== "https:") {
        throw new Error(`Refusing non-https redirect (${nextUrl.protocol}) while fetching v1.38 reference.`);
      }
      currentUrl = nextUrl;
      continue;
    }
    break;
  }

  if (!response?.ok) {
    throw new Error(`Failed to fetch v1.38 reference (HTTP ${response?.status ?? "unknown"} from ${currentUrl.origin}${currentUrl.pathname}).`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const actualSha = createHash("sha256").update(bytes).digest("hex");
  if (actualSha !== expectedSha256) {
    throw new Error(`v1.38 reference SHA-256 mismatch: expected ${expectedSha256}, got ${actualSha}.`);
  }

  mkdirSync(refDir, { recursive: true, mode: 0o700 });
  const dest = path.join(refDir, "docs-site-v1.38.html");
  writeFileSync(dest, bytes, { mode: 0o600 });
  return dest;
}

function summarizeCaptures(summaryJson) {
  const captures = Array.isArray(summaryJson?.captures) ? summaryJson.captures : [];
  let passed = 0;
  let rasterOnly = 0;
  let failed = 0;
  let notComparable = 0;
  let other = 0;
  for (const cap of captures) {
    const status = String(cap?.status ?? "");
    if (status === "pass" || status === "allowed" || status === "shifted") passed += 1;
    else if (status === "raster-only") rasterOnly += 1;
    else if (status === "FAIL" || cap?.pass === false) failed += 1;
    else if (status.startsWith("not comparable")) notComparable += 1;
    else other += 1;
  }
  return { total: captures.length, passed, rasterOnly, failed, notComparable, other };
}

function formatMarkdownSummary(report) {
  const lines = [
    "### Hosted v1.38 parity matrix",
    "",
    `- Scales: \`${report.scales.join(",")}\` · Widths: \`${DEFAULT_WIDTHS}\` · DPR: \`${DEFAULT_DPRS}\` · Touch at 412`,
    ...(report.states ? [`- States: \`${report.states.join(",")}\``] : []),
    "",
    "| Component | Exit | Total | Pass | Raster-only | Fail | Not comparable |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const item of report.components) {
    const c = item.counts;
    lines.push(`| \`${item.component}\` | ${item.exitCode} | ${c.total} | ${c.passed} | ${c.rasterOnly} | ${c.failed} | ${c.notComparable} |`);
  }
  if (report.allowances.skipped) {
    lines.push("", `Allowance report: skipped (${report.allowances.reason}).`);
  } else {
    lines.push(
      "",
      `Allowance report: exit ${report.allowances.exitCode} (schema errors: ${report.allowances.schemaErrors}, comment-only errors: ${report.allowances.commentOnlyErrors}, open triggers: ${report.allowances.openTriggers}).`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

export async function runHostedParity({
  repoDir = process.cwd(),
  outDir,
  refDir,
  referenceFile,
  components,
  scales,
  states = null,
  stepSummaryPath = null,
  githubOutputPath = null,
  spawnSyncImpl = spawnSync,
}) {
  assertSafeDirs({ repoDir, outDir, refDir });
  if (!components.length) throw new Error("No parity components selected.");
  mkdirSync(outDir, { recursive: true });

  const parityEntry = path.join(repoDir, "scripts/tooling/parity.mjs");
  if (!existsSync(parityEntry)) throw new Error(`Missing parity script at ${parityEntry}.`);

  const results = [];
  let anyParityFailure = false;

  // Serial per component, one Chromium worker at a time.
  for (const id of components) {
    const compOut = path.join(outDir, id);
    const args = [
      parityEntry,
      "--v138", referenceFile,
      "--out", compOut,
      "--component", id,
      "--widths", DEFAULT_WIDTHS,
      "--dpr", DEFAULT_DPRS,
      "--scale", scales.join(","),
      "--touch",
    ];
    if (states?.length) args.push("--states", states.join(","));

    const child = spawnSyncImpl(process.execPath, args, { cwd: repoDir, stdio: "inherit" });
    const exitCode = child.status ?? 1;
    const summaryFile = path.join(compOut, "summary.json");
    let summaryJson = null;
    if (existsSync(summaryFile)) {
      try { summaryJson = JSON.parse(readFileSync(summaryFile, "utf8")); } catch { summaryJson = null; }
    }
    const counts = summarizeCaptures(summaryJson);
    const pass = exitCode === 0 && summaryJson?.pass === true;
    if (!pass) anyParityFailure = true;
    results.push({
      component: id,
      exitCode,
      pass,
      counts,
      summaryPath: existsSync(summaryFile) ? `${id}/summary.json` : null,
    });
  }

  // Machine-readable allowance report (when present on the target ref).
  const allowancesEntry = path.join(repoDir, "scripts/tooling/parity-allowances.mjs");
  let allowances = { skipped: true, reason: "scripts/tooling/parity-allowances.mjs not present on target ref" };
  let allowanceSchemaFailure = false;
  if (existsSync(allowancesEntry)) {
    const child = spawnSyncImpl(process.execPath, [allowancesEntry, "--no-write", "--json"], {
      cwd: repoDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exitCode = child.status ?? 1;
    let parsed = null;
    try { parsed = JSON.parse(child.stdout || ""); } catch { parsed = null; }
    if (parsed) {
      writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(parsed, null, 2)}\n`);
      const schemaErrors = parsed.schemaErrors?.length ?? 0;
      const commentOnlyErrors = parsed.commentOnlyErrors?.length ?? 0;
      const evidenceErrors = parsed.evidenceErrors?.length ?? 0;
      const openTriggers = parsed.openTriggers?.length ?? 0;
      if (schemaErrors > 0 || commentOnlyErrors > 0 || evidenceErrors > 0) allowanceSchemaFailure = true;
      allowances = { skipped: false, exitCode, schemaErrors, commentOnlyErrors, evidenceErrors, openTriggers };
    } else {
      const fallback = { skipped: false, exitCode, error: (child.stderr || child.stdout || "unparseable JSON").trim() };
      writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(fallback, null, 2)}\n`);
      allowanceSchemaFailure = true;
      allowances = { skipped: false, exitCode, schemaErrors: 1, commentOnlyErrors: 0, evidenceErrors: 0, openTriggers: 0 };
    }
  } else {
    writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(allowances, null, 2)}\n`);
  }

  const ok = !anyParityFailure && !allowanceSchemaFailure;
  const report = {
    schemaVersion: 1,
    ok,
    scales,
    states,
    components: results,
    allowances,
  };
  writeFileSync(path.join(outDir, "parity-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  if (githubOutputPath) appendFileSync(githubOutputPath, "has_artifacts=true\n");
  if (stepSummaryPath) appendFileSync(stepSummaryPath, formatMarkdownSummary(report));
  return { ok, exitCode: ok ? 0 : 1, report };
}

async function main() {
  const repoDir = process.cwd();
  const outDir = process.env.PARITY_OUT;
  const refDir = process.env.PARITY_REF_DIR;
  assertSafeDirs({ repoDir, outDir, refDir });

  const explicit = String(process.env.PARITY_COMPONENTS ?? "").trim();
  const components = explicit
    ? parseComponents(explicit, { repoDir })
    : resolveChangedComponents(changedPathsAgainstBase(repoDir), { repoDir });
  if (!components.length) {
    throw new Error("No parity components specified and no changed parity components detected relative to origin/v5. Pass inputs.components (e.g. j3radiogroup).");
  }
  const scales = parseScales(process.env.PARITY_SCALES);
  const states = parseStates(process.env.PARITY_STATES);

  const referenceFile = await fetchReference({
    url: process.env.V138_REFERENCE_URL,
    token: process.env.V138_REFERENCE_TOKEN,
    refDir,
    expectedSha256: REFERENCE_SHA256,
  });

  const { exitCode } = await runHostedParity({
    repoDir,
    outDir,
    refDir,
    referenceFile,
    components,
    scales,
    states,
    stepSummaryPath: process.env.GITHUB_STEP_SUMMARY || null,
    githubOutputPath: process.env.GITHUB_OUTPUT || null,
  });
  process.exitCode = exitCode;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
