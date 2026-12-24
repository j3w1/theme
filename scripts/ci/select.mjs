#!/usr/bin/env node
// The workflow and local inspection use the same path and gate decisions.
// Node built-ins only, so it runs before any dependency install. The same
// inputs always give the same plan.
//
//   node scripts/ci/select.mjs --event pull_request --base <sha> --head <sha>
//   node scripts/ci/select.mjs --event push --base <base sha> --head <sha> [--ref <ref>]
//   (a pull request also reads its branch name from --head-ref or $GITHUB_HEAD_REF)
//   node scripts/ci/select.mjs --event workflow_dispatch --head <sha> [--full]
//
// Writes the plan as JSON to stdout, and to $GITHUB_OUTPUT when set.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256Hex } from "../lib/host-install/files.mjs";
import { HOSTS, PORTS, linuxJobs } from "./shards.mjs";
import { git as queryGit, gitBytes } from "../tooling/git.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const registryPath = path.join(root, "scripts/ci/proofs.json");
const SHA = /^[0-9a-f]{40}$/;

const CORE = ["select", "check", "pack", "clean-install-proof", "release-dry-run", "ui-browser", "docs-browser"];
const DOC_GENERATORS = new Set([
  "scripts/generate.mjs",
  "scripts/lib/exports.mjs",
  "scripts/lib/generators.mjs",
]);
export const MANDATORY_JOBS = [...CORE, ...linuxJobs([])];
export const WINDOWS_JOBS = [
  "windows-port",
  "windows-lockscreen",
  "windows-install",
  "windows-native",
];

// Base and head control files widen selection to every port.
export const CONTROLS = [
  ".github/workflows/**",
  ".github/actions/**",
  "scripts/ci/**",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "packages/*/package.json",
  "packages/*/playwright.config.mjs",
  "packages/*/tsconfig*.json",
  "playwright.ui.config.mjs",
  "tsconfig.json",
];

// Active v5 browser specs: the @j3w1/ui Playwright suite plus the two
// site-independent Windows port browser specs and the specs of the docs site.
const ACTIVE_BROWSER_SPECS = [
  "packages/ui/tests/browser/ui.spec.mjs",
  "tests/browser/windows-markdown.spec.js",
  "tests/browser/windows-search.spec.js",
  "tests/browser/site-speed.spec.js",
  "tests/browser/docs-shell.spec.js",
  "tests/browser/site-links.spec.js",
  "tests/browser/rc-site-quality.spec.js",
];

// Which active v5 browser specs import each file, directly or transitively.
export function browserImporters(dir = root) {
  const specs = ACTIVE_BROWSER_SPECS.filter((rel) => existsSync(path.join(dir, rel)));
  const uiBrowserDir = path.join(dir, "packages/ui/tests/browser");
  if (existsSync(uiBrowserDir)) {
    for (const f of readdirSync(uiBrowserDir)) {
      const rel = `packages/ui/tests/browser/${f}`;
      if (rel.endsWith(".spec.mjs") && !specs.includes(rel) && statSync(path.join(dir, rel)).isFile()) {
        specs.push(rel);
      }
    }
  }
  const importsOf = (file) => {
    let text = "";
    try { text = readFileSync(path.join(dir, file), "utf8"); } catch { return []; }
    return [...text.matchAll(/(?:from\s*|import\s*\(\s*|import\s+)["'](\.{1,2}\/[^"']+)["']/g)].map((m) =>
      path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1])),
    );
  };
  const map = {};
  for (const spec of specs) {
    const seen = new Set();
    const todo = [spec];
    while (todo.length) {
      const f = todo.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      if (/\.(?:m?js|ts)$/.test(f)) todo.push(...importsOf(f));
    }
    for (const f of seen) if (f !== spec) (map[f] ??= new Set()).add(spec);
  }
  return Object.fromEntries(Object.entries(map).map(([f, set]) => [f, [...set].sort()]));
}

export function globToRegExp(glob) {
  let out = "";
  const names = [];
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      i += 1;
      if (glob[i + 1] === "/") { out += "(?:.*/)?"; i += 1; } else out += ".*";
    } else if (c === "*") out += "[^/]*";
    else if (c === "{") { const end = glob.indexOf("}", i); names.push(glob.slice(i + 1, end)); out += "([^/]+?)"; i = end; }
    else out += c.replace(/[.+?^$()|[\]\\]/g, "\\$&");
  }
  return { re: new RegExp(`^${out}$`), names };
}

const matches = (glob, file) => {
  const { re, names } = globToRegExp(glob);
  const m = file.match(re);
  return m ? Object.fromEntries(names.map((n, k) => [n, m[k + 1]])) : null;
};

// The base commit's control list applies too, so a change cannot drop a file
// from CONTROLS silently.
export function baseControls(base) {
  if (!SHA.test(base ?? "")) return [];
  try {
    const text = execFileSync("git", ["show", `${base}:scripts/ci/select.mjs`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const block = text.match(/export const CONTROLS = \[([\s\S]*?)\];/)?.[1] ?? "";
    return [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  } catch { return []; }
}

function conditionalJobsFor(registry, event, ref) {
  const entries = Object.entries(registry.conditional ?? {});
  const jobs = [];
  for (const [name, meta] of entries) {
    if (!Array.isArray(meta.events) || !meta.events.includes(event)) continue;
    if (ref && ["release", "deploy", "npm"].includes(name) && !ref.startsWith("refs/tags/v")) continue;
    if (event === "push" && ref) {
      if ((name === "telegram-gate" || name === "telegram") && ref !== "refs/heads/main") continue;
    }
    jobs.push(name);
  }
  return jobs.sort();
}

// The last check before a change is in v5 covers everything, whatever it touches:
// a push to v5 and a pull request from a batch branch (theme5/batch-<number>).
export const fullByRule = (event, ref, headRef) => {
  if (event === "push" && ref === "refs/heads/v5") return "push to v5";
  if (event === "pull_request" && /^theme5\/batch-\d+$/.test(headRef ?? "")) return "batch pull request";
  return null;
};

// Only known non-port inputs can narrow a run. A new generator, schema,
// tool, fixture or port with no rule gets full coverage by default.
const corePaths = [
  /^(?:README|AGENTS|CLAUDE|CHANGELOG|LICENSE)\.md$/,
  /^(?:docs|agents|spec)\/.+\.(?:md|html|json)$/,
  /^packages\/ui\/(?:src\/|tests\/|examples\/|cli\/|README\.md$|LICENSE\.md$)/,
  /^\.changeset\/[^/]+\.(?:md|json)$/,
  /^site\/(?:\.vitepress|lib|pages)\//,
  /^lighthouserc\.json$/,
  /^scripts\/site-(?:check|routes|speed|versions)\.mjs$/,
  /^exports\/(?:token-tables|ui|parity)\//,
  /^exports\/(?:theme\.(?:full|compact)\.md|llms(?:-full)?\.txt|(?:digests|token-usage|contrast)\.json|contrast\.md)$/,
  // Not scripts/lib/ui-rules.mjs: the Obsidian and port artifact tests import it through exports.mjs.
  /^scripts\/lib\/ui-(?:cli-metadata|metadata|page-text|skill)\.mjs$/,
  /^scripts\/lib\/retired-values\.json$/,
  /^scripts\/verify-clean-install\.mjs$/,
  /^schemas\/(?:doc|release-comparison|ui-contract)\.mjs$/,
  /^schemas\/json\/(?:doc-frontmatter|ui-contract|release-(?:catalogue|comparison|migration))\.schema\.json$/,
  /^scripts\/tooling\/(?:cli|page-check|static-server)\.mjs$/,
  /^tests\/browser\/components\/[^/]+\.spec\.js$/,
  /^tests\/browser\/(?:docs-shell|site-(?:links|speed))\.spec\.js$/,
  /^tests\/page-(?:allow|leak)\/[^/]+\.json$/,
  /^tests\/(?:site|ui)-[^/]+\.test\.js$/,
  /^tests\/(?:chrome-controls|css-prefix|density-default|encoding|evidence-scope|exports|fonts|foundation-selection|hex-literals|manifest|private-material|q6-removal|readable-heritage|references|release-comparison|spec-prose)\.test\.js$/,
];

function portsFor(file, controls, reasons) {
  // These two CI tools have narrower owners than the scripts/ci/** default.
  if (file === "scripts/ci/deployed.mjs" || file === "scripts/tooling/npm.mjs") return ["telegram"];
  if (file === "scripts/ci/prepare-windows-compiler.ps1") return ["windows"];
  // The Telegram suite rejects passing peer-name pairs in the contrast report.
  if (file === "spec/contrast.json" || file === "exports/contrast.json") return ["telegram"];
  if (controls.some(g => matches(g, file))) {
    reasons.push(file + ": control file");
    return PORTS;
  }
  const port = /^ports\/([^/]+)\/(.+)$/.exec(file);
  if (port && PORTS.includes(port[1])) {
    if (["claude-code", "codex"].includes(port[1]) && port[2] === "host.json") return [port[1], "orca"];
    return [port[1]];
  }
  const generator = /^scripts\/lib\/(chatgpt|obsidian|orca|telegram)-port\.mjs$/.exec(file);
  if (generator) return [generator[1]];
  if (file === "schemas/chatgpt.mjs") return ["chatgpt"];
  if (["schemas/lock.mjs", "schemas/json/theme.lock.schema.json"].includes(file)) return HOSTS;
  if (/^scripts\/(?:lib\/windows-(?:port|template|folder-icon|markdown)\.mjs$|windows\/)/.test(file)) return ["windows"];
  if (file === "tests/agent-port-colors.test.js") return ["claude-code", "codex"];
  const fixture = /^tests\/(?:(?:helpers|fixtures|browser)\/)?(windows|chatgpt|obsidian|orca|telegram)-/.exec(file);
  if (fixture) return [fixture[1]];
  if (corePaths.some(pattern => pattern.test(file))) return [];
  reasons.push(file + ": shared or unclassified input");
  return PORTS;
}

export function jobsFor(ports, windows = ports.length > 0) {
  return [...CORE, ...linuxJobs(ports), ...(windows ? WINDOWS_JOBS : [])].sort();
}

export function plan({ registry, event, paths, full = false, ref = null, headRef = null, controls = CONTROLS }) {
  const reasons = [];
  const tag = event === "push" && ref?.startsWith("refs/tags/");
  if (tag) reasons.push("tag push");
  if (full || event === "workflow_dispatch") reasons.push("full run requested");
  const rule = fullByRule(event, ref, headRef);
  if (rule) reasons.push(rule);
  if (!Array.isArray(paths)) reasons.push("missing or incomplete diff");
  const fullMatrix = reasons.length > 0;
  const selected = new Set(fullMatrix ? PORTS : []);
  let hasDocGenerator = false;
  let needsWindows = fullMatrix;
  for (const file of paths ?? []) {
    if (DOC_GENERATORS.has(file) && !controls.some(glob => matches(glob, file))) {
      hasDocGenerator = true;
      reasons.push(file + ": documentation generator (all Linux shards)");
      continue;
    }
    const ids = portsFor(file, controls, reasons);
    for (const id of ids) selected.add(id);
    if (ids === PORTS || ids.includes("windows") || file.startsWith("ports/")) needsWindows = true;
    if (ids.length && ids.length < PORTS.length) reasons.push(file + ": " + ids.join(", "));
  }
  const ports = hasDocGenerator ? PORTS : PORTS.filter(id => selected.has(id));
  const windows = hasDocGenerator ? needsWindows : ports.length > 0;
  const body = {
    schemaVersion: registry.schemaVersion,
    event, floor: true, ports, windows,
    proofs: jobsFor(ports, windows),
    conditional: conditionalJobsFor(registry, event, ref),
    paths: paths?.length ?? null,
    reasons: [...new Set(reasons)].sort().slice(0, 40),
  };
  return { ...body, planHash: sha256Hex(JSON.stringify(body)) };
}

// Every gate dependency has a result, including jobs skipped by an if.
// Reconstruct the job set from the port IDs and the native Windows flag
// before trusting the skip list.
export function verifyGate(needs, event, ref, headRef) {
  if (needs.select?.result !== "success") throw new Error("Selection failed or missing");
  const { ports, proofs, windows } = needs.select.outputs;
  const ids = JSON.parse(ports);
  const requireFull = event === "workflow_dispatch" || ref?.startsWith("refs/tags/") || fullByRule(event, ref, headRef) !== null;
  if (!Array.isArray(ids) || JSON.stringify(PORTS.filter(id => ids.includes(id))) !== ports ||
      (requireFull && ids.length !== PORTS.length)) {
    throw new Error("Invalid port selection");
  }
  if ((windows !== "true" && windows !== "false") ||
      (windows === "true" && ids.length === 0) ||
      (windows === "false" && (requireFull || (ids.length > 0 && ids.length < PORTS.length)))) {
    throw new Error("Invalid native Windows selection");
  }
  const required = jobsFor(ids, windows === "true");
  const all = jobsFor(PORTS);
  if (JSON.stringify(required) !== proofs || JSON.stringify(Object.keys(needs).sort()) !== JSON.stringify(all)) {
    throw new Error("Inconsistent selection or missing job results");
  }
  for (const name of all) {
    const expected = required.includes(name) ? "success" : "skipped";
    if (needs[name]?.result !== expected) throw new Error(name + " expected " + expected + ", got " + needs[name]?.result);
  }
}

/** A173: a v* tag needs every site size budget to be a gate ("error"), not report-only ("warn"). */
export function verifySizeBudgets(ref, lighthouse) {
  if (!ref?.startsWith("refs/tags/v")) return;
  const assertions = lighthouse?.ci?.assert?.assertions ?? {};
  const open = ["document", "stylesheet", "script", "total"]
    .filter((kind) => assertions[`resource-summary:${kind}:size`]?.[0] !== "error");
  if (open.length) {
    throw new Error(`Site size budgets are still report-only (${open.join(", ")}): set the release limits and make them "error" in lighthouserc.json (A173)`);
  }
}

const git = (...args) => queryGit(args, { cwd: root });

export function changedPaths(base, head, event = "pull_request", cwd = root) {
  if (!SHA.test(base ?? "") || !SHA.test(head ?? "")) return null;
  try {
    const options = { cwd, stdio: ["ignore", "pipe", "ignore"] };
    const from = event === "push" ? base : queryGit(["merge-base", "--all", base, head], options);
    if (!SHA.test(from)) return null;
    const out = gitBytes(["diff", "--name-only", "--no-renames", "-z", from, head, "--"], options);
    if (!out.length) return [];
    if (out.at(-1) !== 0) return null;
    // Git emits path bytes directly, so a leading U+FEFF belongs to the filename.
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(out).slice(0, -1).split("\0").sort();
  } catch { return null; }
}

export function summary(p) {
  return [
    `### Plan \`${p.planHash.slice(0, 12)}\``,
    "",
    `- Changed paths: ${p.paths ?? "unknown"}`,
    `- Ports: ${p.ports.join(", ") || "none"}`,
    `- Required jobs (release-gate): ${p.proofs.join(", ")}`,
    `- Conditional candidates by event and ref (runtime conditions still apply): ${p.conditional.length ? p.conditional.join(", ") : "none"}`,
    ...(p.reasons.length ? ["", "Reasons:", ...p.reasons.map((r) => `- ${r}`)] : []),
    "",
  ].join("\n");
}

/**
 * Why a run started by hand with npm=true can not publish, or null. Without this check the `npm` job would only be
 * skipped, and the run would end green with nothing published.
 */
export function npmRefusal({ requested, ref, publish, dryRun }) {
  if (!requested) return null;
  if (!ref?.startsWith("refs/tags/v")) return `npm=true needs a release tag, not ${ref}: gh workflow run ci.yml --ref v<version> -f npm=true`;
  if (dryRun) return "The repository variable NPM_PUBLISH_DRY_RUN is 'true', so nothing may be published.";
  if (!publish) return "The repository variable NPM_PUBLISH is not 'enabled'. Set it once the npm environment is ready (docs/release.md).";
  return null;
}

function main(argv) {
  if (argv.includes("--npm-request")) {
    const env = process.env;
    const refusal = npmRefusal({
      requested: env.NPM_REQUESTED === "true", ref: env.GITHUB_REF, publish: env.NPM_PUBLISH === "enabled", dryRun: env.NPM_PUBLISH_DRY_RUN?.toLowerCase() === "true", // GitHub compares without case.
    });
    if (refusal) throw new Error(refusal);
    console.log(env.NPM_REQUESTED === "true" ? "npm requested for this tag." : "npm not requested by hand.");
    return;
  }
  if (argv.includes("--gate")) {
    verifyGate(JSON.parse(process.env.NEEDS), process.env.GITHUB_EVENT_NAME, process.env.GITHUB_REF, process.env.GITHUB_HEAD_REF);
    verifySizeBudgets(process.env.GITHUB_REF, JSON.parse(readFileSync(path.join(root, "lighthouserc.json"), "utf8")));
    console.log("All selected proofs passed.");
    return;
  }
  const arg = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
  const event = arg("event") ?? "workflow_dispatch";
  const resolve = (ref) => { try { return git("rev-parse", "--verify", `${ref}^{commit}`); } catch { return ref; } };
  const head = resolve(arg("head") ?? "HEAD");
  const base = arg("base") ? resolve(arg("base")) : undefined;
  const ref = arg("ref") ?? process.env.GITHUB_REF ?? null;
  const headRef = arg("head-ref") ?? process.env.GITHUB_HEAD_REF ?? null;
  const full = argv.includes("--full");
  const registry = JSON.parse(readFileSync(registryPath, "utf8"));
  const paths = changedPaths(base, head, event);
  const controls = [...new Set([...CONTROLS, ...baseControls(base)])].sort();
  const result = { ...plan({ registry, event, paths, full, ref, headRef, controls }), base: base ?? null, head };
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (process.env.GITHUB_OUTPUT) {
    const lines = {
      ports: JSON.stringify(result.ports),
      proofs: JSON.stringify(result.proofs),
      windows: JSON.stringify(result.windows),
    };
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(lines).map(([k, v]) => `${k}=${v}\n`).join(""));
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
