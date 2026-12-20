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
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REFERENCE_SHA256 = "84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10";
export const REFERENCE_FILENAME = "docs-site-v1.38.html";
export const ALLOWED_SCALES = ["0.8", "1", "1.15", "1.3", "2"];
export const DEFAULT_WIDTHS = "1440,1280,1024,412";
export const DEFAULT_DPRS = "1,1.25,1.5,2";

const OPEN_TRIGGER_PROBLEM_RE = /^Temporary allowance .+ waits on issue #(\d+) \(OPEN\)/;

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

export function assertNoSymlinks(rootDir, { forbidFilename = REFERENCE_FILENAME } = {}) {
  const resolved = path.resolve(rootDir);
  if (!existsSync(resolved)) return;
  const rootStat = lstatSync(resolved);
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Refusing symbolic link at artifact root: ${resolved}`);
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

function readRegularNoFollow(filePath) {
  const resolved = path.resolve(filePath);
  let fd;
  try {
    fd = openSync(resolved, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0));
    const st = fstatSync(fd);
    if (!st.isFile()) throw new Error(`Reference path ${resolved} is not a regular file.`);
    return readFileSync(fd);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

export function stageReference({
  sourceFile,
  refDir,
  outDir = null,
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
    assertSafeDirs({ repoDir, outDir, refDir });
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
  const flags =
    fsConstants.O_WRONLY |
    fsConstants.O_CREAT |
    fsConstants.O_EXCL |
    (fsConstants.O_NOFOLLOW ?? 0);
  let fd;
  try {
    fd = openSync(dest, flags, 0o600);
    writeFileSync(fd, bytes);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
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

export function cleanChildEnv(baseEnv = process.env, { includeGhToken = false } = {}) {
  const env = {};
  for (const [key, value] of Object.entries(baseEnv)) {
    if (value === undefined) continue;
    if (/^V138_REFERENCE/i.test(key)) continue;
    if (!includeGhToken && (key === "GH_TOKEN" || key === "GITHUB_TOKEN")) continue;
    env[key] = value;
  }
  return env;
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

export function summarizeCaptures(summaryJson) {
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
    else if (status.startsWith("not comparable")) notComparable += 1;
    else if (status === "FAIL" || cap?.pass === false) failed += 1;
    else other += 1;
  }
  return { total: captures.length, passed, rasterOnly, failed, notComparable, other };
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
  // A non-zero exit with zero reported problems is still an unexpected failure.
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
      `Allowance report: exit ${report.allowances.exitCode} (schema errors: ${report.allowances.schemaErrors}, comment-only errors: ${report.allowances.commentOnlyErrors}, evidence errors: ${report.allowances.evidenceErrors}, non-open problems: ${report.allowances.nonOpenProblems}, open triggers: ${report.allowances.openTriggers}).`,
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
  expectedSha256 = REFERENCE_SHA256,
  stepSummaryPath = null,
  githubOutputPath = null,
  env = process.env,
  spawnSyncImpl = spawnSync,
}) {
  assertSafeDirs({ repoDir, outDir, refDir });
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
    if (states?.length) args.push("--states", states.join(","));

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
    const child = spawnSyncImpl(process.execPath, [allowancesEntry, "--no-write", "--json"], {
      cwd: repoDir,
      env: allowancesEnv,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exitCode = child.status ?? 1;
    let parsed = null;
    try { parsed = JSON.parse(child.stdout || ""); } catch { parsed = null; }
    if (parsed) {
      writeFileSync(path.join(outDir, "allowances.json"), `${JSON.stringify(parsed, null, 2)}\n`);
      allowances = evaluateAllowancesReport(exitCode, parsed);
    } else {
      const fallback = { skipped: false, exitCode, error: (child.stderr || child.stdout || "unparseable JSON").trim() };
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
    states,
    components: results,
    allowances,
  };
  writeFileSync(path.join(outDir, "parity-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  // Refuse artifact upload if any subprocess created a symlink or placed the reference HTML inside outDir.
  assertNoSymlinks(outDir);
  if (githubOutputPath) appendFileSync(githubOutputPath, "has_artifacts=true\n");
  if (stepSummaryPath) appendFileSync(stepSummaryPath, formatMarkdownSummary(report));
  return { ok, exitCode: ok ? 0 : 1, report };
}

async function main(argv = process.argv.slice(2)) {
  const repoDir = process.cwd();
  if (argv.includes("--stage-reference")) {
    const dest = stageReference({
      sourceFile: process.env.PARITY_REF_SOURCE,
      refDir: process.env.PARITY_REF_DIR,
      outDir: process.env.PARITY_OUT || null,
      repoDir,
      expectedSha256: REFERENCE_SHA256,
    });
    console.log(`Staged verified v1.38 reference (${REFERENCE_SHA256.slice(0, 12)}) at ${dest}.`);
    return;
  }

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
  const referenceFile = verifyStagedReference(path.join(refDir, REFERENCE_FILENAME), REFERENCE_SHA256);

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
