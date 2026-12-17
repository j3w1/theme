#!/usr/bin/env node
// Local inventory of release-gate prerequisites and possible conditional jobs.
// ci.yml does not invoke this selector. Event and ref alone cannot resolve
// PR authorship, opt-in variables, upstream results or publication decisions.
// Node built-ins only, so it runs before any dependency install. The same
// inputs always give the same plan.
//
//   node scripts/ci/select.mjs --event pull_request --base <sha> --head <sha>
//   node scripts/ci/select.mjs --event push --base <base sha> --head <sha> [--ref <ref>]
//   node scripts/ci/select.mjs --event workflow_dispatch --head <sha> [--full]
//
// Writes the plan as JSON to stdout, and to $GITHUB_OUTPUT when set.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256Hex } from "../lib/host-install/files.mjs";
import { git as queryGit } from "../tooling/git.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const registryPath = path.join(root, "scripts/ci/proofs.json");
const SHA = /^[0-9a-f]{40}$/;

// Mandatory v5 jobs that ci.yml runs on every push, pull_request, and
// workflow_dispatch, all required by release-gate.
export const MANDATORY_JOBS = [
  "check",
  "pack",
  "clean-install-proof",
  "ui-browser",
  "windows-port",
  "windows-lockscreen",
  "windows-install",
  "windows-native",
];

// Base and head control files inform plan reasons only (up to 40 reasons).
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
// site-independent Windows port browser specs. Site-dependent tests/browser/
// specs are deferred pending the portal replacement (docs/ci.md).
const ACTIVE_BROWSER_SPECS = [
  "packages/ui/tests/browser/ui.spec.mjs",
  "tests/browser/windows-markdown.spec.js",
  "tests/browser/windows-search.spec.js",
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
    if (event === "push" && ref) {
      if (name === "release" && !ref.startsWith("refs/tags/v")) continue;
      if ((name === "telegram-gate" || name === "telegram") && ref !== "refs/heads/main") continue;
    }
    jobs.push(name);
  }
  return jobs.sort();
}

export function plan({ registry, event, paths, full = false, reason = null, ref = null, controls = CONTROLS }) {
  const mandatory = [...new Set(registry.mandatory ?? MANDATORY_JOBS)].sort();
  const reasons = [
    "Every push, pull_request and workflow_dispatch requires all eight jobs to succeed for release-gate",
  ];
  if (full) reasons.push(reason ?? "full run requested");
  if (paths === null) reasons.push(reason ?? "the changed paths could not be determined");
  for (const file of paths ?? []) {
    if (controls.some((g) => matches(g, file))) {
      reasons.push(`${file}: control file`);
    }
  }
  const conditional = conditionalJobsFor(registry, event, ref);
  const body = {
    schemaVersion: 3,
    event,
    floor: true,
    proofs: mandatory,
    conditional,
    paths: paths === null ? null : paths.length,
    reasons: [...new Set(reasons)].sort().slice(0, 40),
  };
  return { ...body, planHash: sha256Hex(JSON.stringify(body)) };
}

const git = (...args) => queryGit(args, { cwd: root });

export function changedPaths(base, head) {
  if (!SHA.test(base ?? "") || !SHA.test(head ?? "")) return null;
  try {
    git("cat-file", "-e", `${base}^{commit}`);
    const mergeBase = git("merge-base", base, head);
    const out = git("diff", "--name-only", "--no-renames", mergeBase, head);
    return out ? out.split("\n").sort() : [];
  } catch { return null; }
}

export function summary(p) {
  return [
    `### Plan \`${p.planHash.slice(0, 12)}\``,
    "",
    `- Changed paths: ${p.paths ?? "unknown"} (mandatory v5 pipeline runs on every event)`,
    `- Mandatory jobs (release-gate): ${p.proofs.join(", ")}`,
    `- Conditional candidates by event and ref (runtime conditions still apply): ${p.conditional.length ? p.conditional.join(", ") : "none"}`,
    ...(p.reasons.length ? ["", "Reasons:", ...p.reasons.map((r) => `- ${r}`)] : []),
    "",
  ].join("\n");
}

function main(argv) {
  const arg = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
  const event = arg("event") ?? "workflow_dispatch";
  const resolve = (ref) => { try { return git("rev-parse", "--verify", `${ref}^{commit}`); } catch { return ref; } };
  const head = resolve(arg("head") ?? "HEAD");
  const base = arg("base") ? resolve(arg("base")) : undefined;
  const ref = arg("ref") ?? process.env.GITHUB_REF ?? null;
  const full = argv.includes("--full");
  const registry = JSON.parse(readFileSync(registryPath, "utf8"));
  const paths = event === "workflow_dispatch" && !base ? null : changedPaths(base, head);
  const reason = event === "workflow_dispatch" && !base ? "manual dispatch without a base requires all eight prerequisites" : null;
  const controls = [...new Set([...CONTROLS, ...baseControls(base)])].sort();
  const result = { ...plan({ registry, event, paths, full, reason, ref, controls }), base: base ?? null, head };
  const json = JSON.stringify(result);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (process.env.GITHUB_OUTPUT) {
    const has = (p) => result.proofs.includes(p);
    const lines = {
      plan: json,
      plan_hash: result.planHash,
      check: String(has("check")),
      pack: String(has("pack")),
      clean_install_proof: String(has("clean-install-proof")),
      ui_browser: String(has("ui-browser")),
      windows_port: String(has("windows-port")),
      windows_lockscreen: String(has("windows-lockscreen")),
      windows_install: String(has("windows-install")),
      windows_native: String(has("windows-native")),
    };
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(lines).map(([k, v]) => `${k}=${v}\n`).join(""));
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
