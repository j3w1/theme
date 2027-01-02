// Whole-file ownership. Mixed suites stay intact. New root tests always run
// in linux-core until assigned, including on docs-only changes.
import { readdirSync } from "node:fs";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { pathToFileURL } from "node:url";

export const PORTS = ["antigravity-cli", "chatgpt", "claude-code", "codex", "ghostty", "obsidian", "orca", "telegram", "warp", "windows"];
export const HOSTS = ["claude-code", "codex", "orca"];

// linux-core runs as two matrix shards. Shard 1 holds the files named below,
// about half of the time; every other file, new ones included, is in shard 2.
export const CORE_FIRST_SHARD = ["site-agent-files.test.js", "site-versions.test.js"];
// Built-package contracts run once in `pack` with REQUIRE_UI_DIST=1 instead of
// running a second time in `linux-core`.
export const PACK_TESTS = ["css-prefix.test.js", "density-default.test.js"];
// Windows-port contracts run in full on native windows-latest (`windows-port` and
// `windows-lockscreen`), so no duplicate Linux shard runs them (D-105).
export const WINDOWS_RUNNER_TESTS = ["windows-port.test.js"];

export function linuxJobs(ports) {
  const jobs = ["linux-core", "linux-exports"];
  if (ports.length) jobs.push("linux-ports");
  if (ports.some(id => HOSTS.includes(id))) jobs.push("linux-host");
  if (ports.includes("orca")) jobs.push("linux-orca");
  if (ports.includes("windows")) jobs.push("linux-windows");
  return jobs;
}

export function owner(name, ports) {
  if (PACK_TESTS.includes(`${name}.test.js`)) return "pack";
  if (WINDOWS_RUNNER_TESTS.includes(`${name}.test.js`)) return "windows-runner";
  if (/^(exports|tokens|token-digest|usage|manifest|contrast|eligibility|references)$/.test(name)) return "linux-exports";
  if (/^(host-install|agent-port-colors)$/.test(name)) return "linux-host";
  if (name.startsWith("orca-")) return "linux-orca";
  if (name.startsWith("windows-")) return "linux-windows";
  if (name.startsWith("port-") || name === "install-guides") return "linux-ports";
  const port = /^(chatgpt|obsidian|telegram)-/.exec(name)?.[1];
  if (port) return ports.includes(port) ? "linux-ports" : null;
  return "linux-core";
}

// `part` is "1/2" or "2/2", only for linux-core. Without it the job's files come back whole.
export function shardFiles(job, ports, files = readdirSync("tests"), part) {
  if (!Array.isArray(ports) || !ports.every(id => PORTS.includes(id)) || !linuxJobs(ports).includes(job)) {
    throw new Error(`Unknown or unselected shard: ${job}`);
  }
  if (part !== undefined && (job !== "linux-core" || !["1/2", "2/2"].includes(part))) {
    throw new Error(`Unknown shard part: ${job} ${part}`);
  }
  const suffix = ".test.js";
  let selected = files.filter(file => file.endsWith(suffix) && owner(file.slice(0, -suffix.length), ports) === job);
  if (part) selected = selected.filter(file => CORE_FIRST_SHARD.includes(file) === (part === "1/2"));
  if (!selected.length) throw new Error(`Empty shard: ${job}${part ? ` ${part}` : ""}`);
  return selected.sort().map(file => `tests/${file}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = shardFiles(process.argv[2], JSON.parse(process.env.PORTS ?? JSON.stringify(PORTS)), undefined, process.argv[3]);
  console.log(files.join("\n"));
  const stream = run({ files });
  // Node counts a file that registered no tests as one synthetic pass.
  // Only real test files emit their own summary. Allow platform skips,
  // but require an actual pass somewhere in the shard.
  let reported = 0;
  let passed = 0;
  process.exitCode = 1;
  stream.on("test:summary", ({ file, success, counts }) => {
    if (file) {
      if (counts.tests) reported++;
      passed += counts.passed;
    } else if (reported !== files.length || !passed) {
      console.error(`Expected ${files.length} test files, got ${reported} with ${passed} passes`);
    } else if (success) process.exitCode = 0;
  });
  stream.compose(spec).pipe(process.stdout);
}
