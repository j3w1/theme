#!/usr/bin/env node
// Hosted v1.38 parity matrix runner for .github/workflows/parity.yml (#408).
// Node built-ins only so the workflow can stage this file in $RUNNER_TEMP and
// run it against an older target ref (such as v5 c207ef6a) that predates it.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  closeSync,
  constants as fsConstants,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";
export const REFERENCE_FILENAME = "docs-site-v1.38.html";
export const ALLOWED_SCALES = ["0.8", "1", "1.15", "1.3", "2"];
export const DEFAULT_WIDTHS = "1440,1280,1024,412";
export const DEFAULT_DPRS = "1,1.25,1.5,2";
export const PAGE_ALLOW_DIR = "tests/page-allow";
// The accepted differences in the top bar of every page. No page id starts with an underscore.
export const PAGE_FRAME_FILE = `${PAGE_ALLOW_DIR}/_frame.json`;
export const PAGE_LEAK_DIR = "tests/page-leak";
export const PAGE_TIMEOUT_MS = 600_000;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const OPEN_TRIGGER_PROBLEM_RE = /^Temporary allowance .+ waits on issue #(\d+) \(OPEN\)/;
const GITHUB_CONTROL_ENV_KEYS = new Set([
  "GITHUB_OUTPUT",
  "GITHUB_ENV",
  "GITHUB_PATH",
  "GITHUB_STATE",
  "GITHUB_STEP_SUMMARY",
]);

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

export function assertSafeDirs({ repoDir = process.cwd(), outDir, refDir, uploadDir = null }) {
  if (!outDir || !refDir) throw new Error("PARITY_OUT and PARITY_REF_DIR must both be set.");
  const repo = realish(repoDir);
  const out = realish(outDir);
  const ref = realish(refDir);
  const upload = uploadDir ? realish(uploadDir) : null;
  const dirs = [
    ["PARITY_OUT", out],
    ["PARITY_REF_DIR", ref],
    ...(upload ? [["PARITY_UPLOAD_DIR", upload]] : []),
  ];
  for (const [label, dir] of dirs) {
    if (inside(dir, repo)) throw new Error(`${label} (${dir}) must be outside the repository (${repo}).`);
  }
  for (let i = 0; i < dirs.length; i += 1) {
    for (let j = i + 1; j < dirs.length; j += 1) {
      const [labelA, dirA] = dirs[i];
      const [labelB, dirB] = dirs[j];
      if (inside(dirA, dirB) || inside(dirB, dirA)) {
        throw new Error(`${labelA} (${dirA}) and ${labelB} (${dirB}) must be disjoint.`);
      }
    }
  }
  return { repo, out, ref, upload };
}

function readRegularNoFollow(filePath) {
  const resolved = path.resolve(filePath);
  let fd;
  try {
    fd = openSync(resolved, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0));
    const st = fstatSync(fd);
    if (!st.isFile()) throw new Error(`Path ${resolved} is not a regular file.`);
    return readFileSync(fd);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function writeExclusiveNoFollow(destPath, bytes, mode = 0o600) {
  const flags =
    fsConstants.O_WRONLY |
    fsConstants.O_CREAT |
    fsConstants.O_EXCL |
    (fsConstants.O_NOFOLLOW ?? 0);
  let fd;
  try {
    fd = openSync(destPath, flags, mode);
    writeFileSync(fd, bytes);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export function assertNoSymlinks(rootDir, { forbidFilename = REFERENCE_FILENAME } = {}) {
  const resolved = path.resolve(rootDir);
  if (!existsSync(resolved)) return;
  const rootStat = lstatSync(resolved);
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Refusing symbolic link at directory root: ${resolved}`);
  }
  const stack = [resolved];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const st = lstatSync(full);
      if (st.isSymbolicLink()) {
        throw new Error(`Refusing symbolic link inside artifact tree: ${full}`);
      }
      if (forbidFilename && entry.name === forbidFilename) {
        throw new Error(`Refusing forbidden reference file inside artifact tree: ${full}`);
      }
      if (st.isDirectory()) stack.push(full);
    }
  }
}

export function stageReference({
  sourceFile,
  refDir,
  outDir = null,
  uploadDir = null,
  repoDir = process.cwd(),
  expectedSha256 = REFERENCE_SHA256,
}) {
  if (!sourceFile || !String(sourceFile).trim()) {
    throw new Error("Missing PARITY_REF_SOURCE (checked-out private v1.38 reference file).");
  }
  if (!refDir || !String(refDir).trim()) {
    throw new Error("Missing PARITY_REF_DIR.");
  }
  if (outDir) {
    assertSafeDirs({ repoDir, outDir, refDir, uploadDir });
  } else {
    const repo = realish(repoDir);
    const ref = realish(refDir);
    if (inside(ref, repo)) throw new Error(`PARITY_REF_DIR (${ref}) must be outside the repository (${repo}).`);
  }

  const bytes = readRegularNoFollow(sourceFile);
  const actualSha = createHash("sha256").update(bytes).digest("hex");
  if (actualSha !== expectedSha256) {
    throw new Error(`v1.38 reference SHA-256 mismatch: expected ${expectedSha256}, got ${actualSha}.`);
  }

  const resolvedRefDir = path.resolve(refDir);
  if (existsSync(resolvedRefDir) && lstatSync(resolvedRefDir).isSymbolicLink()) {
    throw new Error(`PARITY_REF_DIR (${resolvedRefDir}) must not be a symbolic link.`);
  }
  mkdirSync(resolvedRefDir, { recursive: true, mode: 0o700 });
  if (lstatSync(resolvedRefDir).isSymbolicLink()) {
    throw new Error(`PARITY_REF_DIR (${resolvedRefDir}) must not be a symbolic link.`);
  }

  const dest = path.join(resolvedRefDir, REFERENCE_FILENAME);
  writeExclusiveNoFollow(dest, bytes, 0o600);
  return dest;
}

export function verifyStagedReference(referenceFile, expectedSha256 = REFERENCE_SHA256) {
  const bytes = readRegularNoFollow(referenceFile);
  const actualSha = createHash("sha256").update(bytes).digest("hex");
  if (actualSha !== expectedSha256) {
    throw new Error(`Staged v1.38 reference SHA-256 mismatch: expected ${expectedSha256}, got ${actualSha}.`);
  }
  return path.resolve(referenceFile);
}

// Strip reference secrets, runner orchestration paths, and GitHub Actions workflow-command
// channels from child processes as accidental-leak hygiene (a1.1, a2.2). The real trust
// boundary is GitHub Actions workflow_dispatch write access on trusted repository refs;
// same-UID subprocesses in a single container are not OS-sandboxed against hostile code.
export function cleanChildEnv(baseEnv = process.env, { includeGhToken = false } = {}) {
  const env = {};
  for (const [key, value] of Object.entries(baseEnv)) {
    if (value === undefined) continue;
    if (/^V138_REFERENCE/i.test(key)) continue;
    if (/^PARITY_/i.test(key)) continue;
    if (GITHUB_CONTROL_ENV_KEYS.has(key)) continue;
    if (!includeGhToken && (key === "GH_TOKEN" || key === "GITHUB_TOKEN")) continue;
    env[key] = value;
  }
  return env;
}

function parityDirOf(repoDir) {
  return path.join(repoDir, "packages/ui/tests/parity");
}

function hasParityFile(repoDir, id) {
  const file = path.join(parityDirOf(repoDir), `${id}.mjs`);
  return existsSync(file) && statSync(file).isFile();
}

// Build a map from repo-relative browser fixture path -> sorted component IDs by inspecting
// every committed parity description in packages/ui/tests/parity/*.mjs (a2.1).
export function parityFixtureMap(repoDir = process.cwd()) {
  const dir = parityDirOf(repoDir);
  const map = new Map();
  if (!existsSync(dir)) return map;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".mjs")) continue;
    const id = entry.name.slice(0, -".mjs".length);
    if (!/^[a-z0-9-]+$/.test(id)) continue;
    const text = readFileSync(path.join(dir, entry.name), "utf8");
    const fixtureMatch = /\bfixture\s*:\s*["']([^"']+)["']/.exec(text);
    const rawFixture = fixtureMatch ? fixtureMatch[1] : "/tests/browser/parity.ts";
    const relFixture = rawFixture.startsWith("/")
      ? `packages/ui${rawFixture}`
      : `packages/ui/${rawFixture}`;
    const normalized = path.posix.normalize(relFixture);
    if (!map.has(normalized)) map.set(normalized, new Set());
    map.get(normalized).add(id);
  }
  return new Map([...map.entries()].map(([k, set]) => [k, [...set].sort()]));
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

// Page ids are the site's route ids; page-check.mjs refuses one its page map does not know.
export function parsePages(raw) {
  const text = String(raw ?? "");
  const ids = text.split(/[\s,]+/).filter(Boolean);
  if (text && !ids.length) throw new Error("inputs.pages names no page.");
  for (const id of ids) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`Page id "${id}" is not kebab-case.`);
  }
  return [...new Set(ids)];
}

export function resolveChangedComponents(changedPaths, { repoDir = process.cwd() } = {}) {
  const found = new Set();
  const fixtures = parityFixtureMap(repoDir);
  const allComponents = new Set([...fixtures.values()].flat());

  for (const rel of changedPaths ?? []) {
    const normalized = path.posix.normalize(String(rel).replace(/\\/g, "/"));
    const parityMatch = /^packages\/ui\/tests\/parity\/([a-z0-9-]+)\.mjs$/.exec(normalized);
    if (parityMatch && hasParityFile(repoDir, parityMatch[1])) {
      found.add(parityMatch[1]);
      continue;
    }
    const compMatch = /^packages\/ui\/src\/components\/(J3[A-Za-z0-9]+)\.vue$/.exec(normalized);
    if (compMatch && hasParityFile(repoDir, compMatch[1].toLowerCase())) {
      found.add(compMatch[1].toLowerCase());
      continue;
    }
    const cssMatch = /^packages\/ui\/src\/styles\/components\/([a-z0-9-]+)\.css$/.exec(normalized);
    if (cssMatch && hasParityFile(repoDir, cssMatch[1])) {
      found.add(cssMatch[1]);
      continue;
    }
    if (fixtures.has(normalized)) {
      for (const id of fixtures.get(normalized)) found.add(id);
      continue;
    }
    if (normalized === "packages/ui/tests/browser/parity-guard.ts") {
      for (const id of allComponents) found.add(id);
    }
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

export function summarizeCaptures(summaryJson) {
  const captures = Array.isArray(summaryJson?.captures) ? summaryJson.captures : [];
  let passed = 0;
  let rasterOnly = 0;
  let failed = 0;
  let notComparable = 0;
  let notApplicable = 0;
  let other = 0;
  for (const cap of captures) {
    const status = String(cap?.status ?? "");
    if (status === "pass" || status === "allowed" || status === "shifted" ||
        (status === "svg-aa-bounded" && cap.pass === true)) passed += 1;
    else if (status === "raster-only") rasterOnly += 1;
    else if (status.startsWith("not comparable")) notComparable += 1;
    else if (status === "not applicable" && cap.pass !== true) notApplicable += 1;
    else if (status === "not applicable") failed += 1; // It was never compared, so it cannot pass (A191).
    else if (status === "FAIL" || cap?.pass === false) failed += 1;
    else other += 1;
  }
  return { total: captures.length, passed, rasterOnly, failed, notComparable, other, ...(notApplicable ? { notApplicable } : {}) };
}

export function evaluateAllowancesReport(exitCode, parsed) {
  if (!parsed || typeof parsed !== "object") {
    return {
      ok: false,
      skipped: false,
      exitCode,
      schemaErrors: 1,
      commentOnlyErrors: 0,
      evidenceErrors: 0,
      openTriggers: 0,
      nonOpenProblems: 1,
    };
  }
  const schemaErrors = Array.isArray(parsed.schemaErrors) ? parsed.schemaErrors.length : 0;
  const commentOnlyErrors = Array.isArray(parsed.commentOnlyErrors) ? parsed.commentOnlyErrors.length : 0;
  const evidenceErrors = Array.isArray(parsed.evidenceErrors) ? parsed.evidenceErrors.length : 0;
  const openTriggerList = Array.isArray(parsed.openTriggers) ? parsed.openTriggers : [];
  const openTriggers = openTriggerList.length;
  const openIssueNums = new Set(
    openTriggerList
      .filter(t => t && t.state === "OPEN" && Number.isInteger(t.issue))
      .map(t => t.issue),
  );
  const problems = Array.isArray(parsed.problems) ? parsed.problems : [];
  let nonOpenProblems = 0;
  for (const problem of problems) {
    const m = OPEN_TRIGGER_PROBLEM_RE.exec(String(problem));
    if (!m || !openIssueNums.has(Number(m[1]))) nonOpenProblems += 1;
  }
  if (exitCode !== 0 && problems.length === 0) nonOpenProblems += 1;

  const ok = schemaErrors === 0 && commentOnlyErrors === 0 && evidenceErrors === 0 && nonOpenProblems === 0;
  return {
    ok,
    skipped: false,
    exitCode,
    schemaErrors,
    commentOnlyErrors,
    evidenceErrors,
    openTriggers,
    nonOpenProblems,
  };
}

function isAllowedUploadPath(relPosix, componentSet) {
  if (relPosix === "parity-report.json" || relPosix === "allowances.json") return true;
  const parts = relPosix.split("/");
  if (parts.length < 2 || !componentSet.has(parts[0])) return false;
  if (parts.length === 2 && (parts[1] === "summary.json" || parts[1] === "summary.md")) {
    return true;
  }
  // Per-capture artifacts written by scripts/tooling/parity.mjs live at <component>/<state>/<profile>/{values.json,diff.png}.
  // Raw v138.png / kit.png captures stay out of uploaded artifacts.
  if (
    parts.length === 4 &&
    (parts[3] === "diff.png" || parts[3] === "values.json") &&
    /^[A-Za-z0-9_.-]+$/.test(parts[1]) &&
    /^[A-Za-z0-9_.-]+$/.test(parts[2])
  ) {
    return true;
  }
  return false;
}

function validateArtifactBytes(relPosix, bytes, referenceSha256) {
  const actualSha = createHash("sha256").update(bytes).digest("hex");
  if (actualSha === referenceSha256) {
    throw new Error(`Refusing to upload artifact matching v1.38 reference SHA-256: ${relPosix}`);
  }
  if (relPosix.endsWith(".png")) {
    if (bytes.length < PNG_MAGIC.length || !bytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
      throw new Error(`Artifact ${relPosix} is not a valid PNG file.`);
    }
    return;
  }
  const text = bytes.toString("utf8");
  if (/<!doctype\s+html\b|<html\b/i.test(text)) {
    throw new Error(`Refusing HTML markup inside text artifact: ${relPosix}`);
  }
  if (relPosix.endsWith(".json")) {
    JSON.parse(text);
  }
}

// Copy only allowlisted, validated summary/values/diff/allowance artifacts into a separate
// upload staging directory so normal runs never accidentally upload docs-site-v1.38.html or
// raw v138.png/kit.png captures (defense-in-depth hygiene; same-UID container runs trust
// collaborator-dispatched repository refs rather than enforcing an OS sandbox).
export function stageUploadArtifacts({
  outDir,
  uploadDir,
  components,
  referenceSha256 = REFERENCE_SHA256,
}) {
  assertNoSymlinks(outDir);
  const resolvedUpload = path.resolve(uploadDir);
  if (existsSync(resolvedUpload)) {
    if (lstatSync(resolvedUpload).isSymbolicLink()) {
      throw new Error(`PARITY_UPLOAD_DIR (${resolvedUpload}) must not be a symbolic link.`);
    }
    if (readdirSync(resolvedUpload).length > 0) {
      throw new Error(`PARITY_UPLOAD_DIR (${resolvedUpload}) must be empty.`);
    }
  }
  mkdirSync(resolvedUpload, { recursive: true, mode: 0o700 });
  if (lstatSync(resolvedUpload).isSymbolicLink()) {
    throw new Error(`PARITY_UPLOAD_DIR (${resolvedUpload}) must not be a symbolic link.`);
  }

  const componentSet = new Set(components);
  const copied = [];
  const stack = [path.resolve(outDir)];
  while (stack.length) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const st = lstatSync(full);
      if (st.isSymbolicLink()) throw new Error(`Refusing symbolic link inside artifact tree: ${full}`);
      if (st.isDirectory()) {
        stack.push(full);
        continue;
      }
      if (!st.isFile()) continue;
      const relPosix = path.relative(path.resolve(outDir), full).split(path.sep).join("/");
      if (!isAllowedUploadPath(relPosix, componentSet)) continue;
      const bytes = readRegularNoFollow(full);
      validateArtifactBytes(relPosix, bytes, referenceSha256);
      const dest = path.join(resolvedUpload, ...relPosix.split("/"));
      mkdirSync(path.dirname(dest), { recursive: true, mode: 0o700 });
      writeExclusiveNoFollow(dest, bytes, 0o600);
      copied.push(relPosix);
    }
  }
  assertNoSymlinks(resolvedUpload);
  return copied.sort();
}

function formatMarkdownSummary(report) {
  const skipped = report.components.some(item => item.counts.notApplicable);
  const lines = [
    "### Hosted v1.38 parity matrix",
    "",
    `- Scales: \`${report.scales.join(",")}\` · Widths: \`${DEFAULT_WIDTHS}\` · DPR: \`${DEFAULT_DPRS}\` · Touch at 412`,
    "",
    `| Component | Exit | Total | Pass | Raster-only | Fail | Not comparable |${skipped ? " Not applicable |" : ""}`,
    `| --- | ---: | ---: | ---: | ---: | ---: | ---: |${skipped ? " ---: |" : ""}`,
  ];
  for (const item of report.components) {
    const c = item.counts;
    lines.push(`| \`${item.component}\` | ${item.exitCode} | ${c.total} | ${c.passed} | ${c.rasterOnly} | ${c.failed} | ${c.notComparable} |${skipped ? ` ${c.notApplicable ?? 0} |` : ""}`);
  }
  if (report.allowances.skipped) {
    lines.push("", `Allowance report: skipped (${report.allowances.reason}).`);
  } else {
    lines.push(
      "",
      `Allowance report: exit ${report.allowances.exitCode} (schema errors: ${report.allowances.schemaErrors}, comment-only errors: ${report.allowances.commentOnlyErrors}, evidence errors: ${report.allowances.evidenceErrors}, non-open problems: ${report.allowances.nonOpenProblems}, open triggers: ${report.allowances.openTriggers}).`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

export async function runHostedParity({
  repoDir = process.cwd(),
  outDir,
  uploadDir,
  refDir,
  referenceFile,
  components,
  scales,
  expectedSha256 = REFERENCE_SHA256,
  stepSummaryPath = null,
  githubOutputPath = null,
  env = process.env,
  spawnSyncImpl = spawnSync,
}) {
  assertSafeDirs({ repoDir, outDir, refDir, uploadDir });
  verifyStagedReference(referenceFile, expectedSha256);
  if (!components.length) throw new Error("No parity components selected.");
  mkdirSync(outDir, { recursive: true });
  assertNoSymlinks(outDir);

  const parityEntry = path.join(repoDir, "scripts/tooling/parity.mjs");
  if (!existsSync(parityEntry)) throw new Error(`Missing parity script at ${parityEntry}.`);

  const parityEnv = cleanChildEnv(env, { includeGhToken: false });
  const allowancesEnv = cleanChildEnv(env, { includeGhToken: true });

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

    const child = spawnSyncImpl(process.execPath, args, { cwd: repoDir, env: parityEnv, stdio: "inherit" });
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
  let allowances = { ok: true, skipped: true, reason: "scripts/tooling/parity-allowances.mjs not present on target ref" };
  if (existsSync(allowancesEntry)) {
    // Redirect stdout to a temporary file under outDir when spawning directly so large JSON reports (>1 MiB)
    // never truncate on Node's default execFile/spawnSync maxBuffer, while remaining compatible with older
    // target refs and injected test stubs.
    const rawStdoutPath = path.join(outDir, ".allowances-stdout.json");
    let child;
    let rawStdout = "";
    if (spawnSyncImpl === spawnSync) {
      const fd = openSync(
        rawStdoutPath,
        fsConstants.O_WRONLY | fsConstants.O_CREAT | fsConstants.O_EXCL | (fsConstants.O_NOFOLLOW ?? 0),
        0o600,
      );
      try {
        child = spawnSyncImpl(process.execPath, [allowancesEntry, "--no-write", "--json"], {
          cwd: repoDir,
          env: allowancesEnv,
          encoding: "utf8",
          maxBuffer: 64 * 1024 * 1024,
          stdio: ["ignore", fd, "pipe"],
        });
      } finally {
        closeSync(fd);
      }
      try {
        rawStdout = existsSync(rawStdoutPath) ? readFileSync(rawStdoutPath, "utf8") : "";
      } finally {
        try { unlinkSync(rawStdoutPath); } catch { /* ignore cleanup errors */ }
      }
    } else {
      child = spawnSyncImpl(process.execPath, [allowancesEntry, "--no-write", "--json"], {
        cwd: repoDir,
        env: allowancesEnv,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
      rawStdout = child.stdout || "";
    }
    const exitCode = child.status ?? 1;
    let parsed = null;
    try { parsed = JSON.parse(rawStdout); } catch { parsed = null; }
    if (parsed) {
      writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(parsed, null, 2)}\n`);
      allowances = evaluateAllowancesReport(exitCode, parsed);
    } else {
      const errText = child.error?.message || child.stderr || rawStdout || "unparseable JSON";
      const fallback = { skipped: false, exitCode, error: String(errText).trim() };
      writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(fallback, null, 2)}\n`);
      allowances = evaluateAllowancesReport(exitCode, null);
    }
  } else {
    writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(allowances, null, 2)}\n`);
  }

  const ok = !anyParityFailure && allowances.ok;
  const report = {
    schemaVersion: 1,
    ok,
    scales,
    components: results,
    allowances,
  };
  writeFileSync(path.join(outDir, "parity-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const uploadedFiles = stageUploadArtifacts({
    outDir,
    uploadDir,
    components,
    referenceSha256: expectedSha256,
  });
  if (githubOutputPath) appendFileSync(githubOutputPath, "has_artifacts=true\n");
  if (stepSummaryPath) appendFileSync(stepSummaryPath, formatMarkdownSummary(report));
  return { ok, exitCode: ok ? 0 : 1, report, uploadedFiles };
}

function formatPagesSummary(report) {
  return [
    "### Hosted v1.38 page compare and leak check",
    "",
    `- Widths: \`${DEFAULT_WIDTHS}\` · DPR: \`1\` · Scale: \`1\``,
    "",
    "| Page | Exit | Captures | Pass | Fail | Leak check |",
    "| --- | ---: | ---: | ---: | ---: | --- |",
    ...report.pages.map(({ page, exitCode, counts, leak }) =>
      `| \`${page}\` | ${exitCode} | ${counts.total} | ${counts.passed} | ${counts.total - counts.passed} | ${leak} |`),
    "",
  ].join("\n");
}

// Where the leak check finds its specimen on a page whose States block does not mark one, as page-check.mjs options.
function leakSpecimenArgs(repoDir, page) {
  const file = path.join(repoDir, PAGE_LEAK_DIR, `${page}.json`);
  if (!existsSync(file)) return [];
  const { state, selector, ...rest } = JSON.parse(readFileSync(file, "utf8"));
  if (![state, selector].every((value) => typeof value === "string" && value.trim()) || Object.keys(rest).length) {
    throw new Error(`${PAGE_LEAK_DIR}/${page}.json must hold exactly a state and a selector.`);
  }
  return ["--state", state, "--selector", selector];
}

// The page compare and the A61 leak check of page-check.mjs for named docs pages, one after the other,
// against the site already built into dist/. A page's declared differences live in tests/page-allow/<id>.json.
export function runHostedPages({
  repoDir = process.cwd(),
  outDir,
  uploadDir,
  refDir,
  referenceFile,
  pages,
  expectedSha256 = REFERENCE_SHA256,
  stepSummaryPath = null,
  githubOutputPath = null,
  env = process.env,
  spawnSyncImpl = spawnSync,
}) {
  assertSafeDirs({ repoDir, outDir, refDir, uploadDir });
  verifyStagedReference(referenceFile, expectedSha256);
  if (!pages.length) throw new Error("No pages selected.");
  const entry = path.join(repoDir, "scripts/tooling/page-check.mjs");
  if (!existsSync(entry)) throw new Error(`Missing page compare script at ${entry}.`);
  mkdirSync(outDir, { recursive: true });
  assertNoSymlinks(outDir);

  const frameFile = path.join(repoDir, PAGE_FRAME_FILE);
  const results = pages.map((page) => {
    const pageOut = path.join(outDir, page);
    const allowFile = path.join(repoDir, PAGE_ALLOW_DIR, `${page}.json`);
    const child = spawnSyncImpl(process.execPath, [
      entry,
      "--mode", "both",
      "--route", page,
      "--v138", referenceFile,
      "--dist", path.join(repoDir, "dist"),
      "--out", pageOut,
      "--widths", DEFAULT_WIDTHS,
      "--timeout", String(PAGE_TIMEOUT_MS),
      ...(existsSync(allowFile) ? ["--allow", allowFile] : []),
      ...(existsSync(frameFile) ? ["--frame", frameFile] : []),
      ...leakSpecimenArgs(repoDir, page),
    ], { cwd: repoDir, env: cleanChildEnv(env), stdio: "inherit" });
    const exitCode = child.status ?? 1;
    let summary = null;
    try { summary = JSON.parse(readFileSync(path.join(pageOut, "summary.json"), "utf8")); } catch { summary = null; }
    const captures = Array.isArray(summary?.captures) ? summary.captures : [];
    const passed = captures.filter((capture) => capture?.pass === true).length;
    // A leak check counts only inside the final docs layout and prose; page-check.mjs reports that apart from ok.
    const check = summary?.leakCheck;
    const leak = !check ? "not run" : check.ok !== true ? "FAIL" : check.gateEligible === true ? "pass" : "not eligible";
    return {
      page,
      exitCode,
      pass: exitCode === 0 && summary?.ok === true && captures.length > 0 && ["pass", "not run"].includes(leak),
      counts: { total: captures.length, passed },
      leak,
    };
  });

  const ok = results.every((result) => result.pass);
  const report = { schemaVersion: 1, ok, pages: results };
  writeFileSync(path.join(outDir, "parity-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const uploadedFiles = stageUploadArtifacts({ outDir, uploadDir, components: pages, referenceSha256: expectedSha256 });
  if (githubOutputPath) appendFileSync(githubOutputPath, "has_artifacts=true\n");
  if (stepSummaryPath) appendFileSync(stepSummaryPath, formatPagesSummary(report));
  return { ok, exitCode: ok ? 0 : 1, report, uploadedFiles };
}

async function main(argv = process.argv.slice(2)) {
  const repoDir = process.cwd();
  if (argv.includes("--stage-reference")) {
    const dest = stageReference({
      sourceFile: process.env.PARITY_REF_SOURCE,
      refDir: process.env.PARITY_REF_DIR,
      outDir: process.env.PARITY_OUT || null,
      uploadDir: process.env.PARITY_UPLOAD_DIR || null,
      repoDir,
      expectedSha256: REFERENCE_SHA256,
    });
    console.log(`Staged verified v1.38 reference (${REFERENCE_SHA256.slice(0, 12)}) at ${dest}.`);
    return;
  }

  const outDir = process.env.PARITY_OUT;
  const uploadDir = process.env.PARITY_UPLOAD_DIR;
  const refDir = process.env.PARITY_REF_DIR;
  assertSafeDirs({ repoDir, outDir, refDir, uploadDir });

  const explicit = String(process.env.PARITY_COMPONENTS ?? "").trim();
  const pages = parsePages(process.env.PARITY_PAGES);
  if (pages.length) {
    if (explicit) throw new Error("Pass either inputs.pages or inputs.components, not both.");
    process.exitCode = runHostedPages({
      repoDir,
      outDir,
      uploadDir,
      refDir,
      referenceFile: verifyStagedReference(path.join(refDir, REFERENCE_FILENAME), REFERENCE_SHA256),
      pages,
      stepSummaryPath: process.env.GITHUB_STEP_SUMMARY || null,
      githubOutputPath: process.env.GITHUB_OUTPUT || null,
    }).exitCode;
    return;
  }
  const components = explicit
    ? parseComponents(explicit, { repoDir })
    : resolveChangedComponents(changedPathsAgainstBase(repoDir), { repoDir });
  if (!components.length) {
    throw new Error("No parity components specified and no changed parity components detected relative to origin/v5. Pass inputs.components (e.g. j3radiogroup).");
  }
  const scales = parseScales(process.env.PARITY_SCALES);
  const referenceFile = verifyStagedReference(path.join(refDir, REFERENCE_FILENAME), REFERENCE_SHA256);

  const { exitCode } = await runHostedParity({
    repoDir,
    outDir,
    uploadDir,
    refDir,
    referenceFile,
    components,
    scales,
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
