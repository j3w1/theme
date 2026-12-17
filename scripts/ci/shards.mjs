// Whole-file ownership. Mixed suites stay intact. New root tests always run
// in linux-core until assigned, including on docs-only changes.
import { readdirSync } from "node:fs";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { pathToFileURL } from "node:url";

export const PORTS = ["chatgpt", "claude-code", "codex", "ghostty", "obsidian", "orca", "telegram", "warp", "windows"];
export const HOSTS = ["claude-code", "codex", "orca"];

export function linuxJobs(ports) {
  const jobs = ["linux-core", "linux-exports"];
  if (ports.length) jobs.push("linux-ports");
  if (ports.some(id => HOSTS.includes(id))) jobs.push("linux-host");
  if (ports.includes("orca")) jobs.push("linux-orca");
  if (ports.includes("windows")) jobs.push("linux-windows", "linux-windows-port");
  return jobs;
}

function owner(name, ports) {
  if (/^(exports|tokens|token-digest|usage|manifest|contrast|eligibility|recipes|references)$/.test(name)) return "linux-exports";
  if (/^(host-install|agent-port-colors)$/.test(name)) return "linux-host";
  if (name.startsWith("orca-")) return "linux-orca";
  if (name === "windows-port") return "linux-windows-port";
  if (name.startsWith("windows-")) return "linux-windows";
  if (name.startsWith("port-") || name === "install-guides") return "linux-ports";
  const port = /^(chatgpt|obsidian|telegram)-/.exec(name)?.[1];
  if (port) return ports.includes(port) ? "linux-ports" : null;
  return "linux-core";
}

export function shardFiles(job, ports, files = readdirSync("tests")) {
  if (!Array.isArray(ports) || !ports.every(id => PORTS.includes(id)) || !linuxJobs(ports).includes(job)) {
    throw new Error(`Unknown or unselected shard: ${job}`);
  }
  const suffix = ".test.js";
  const selected = files.filter(file => file.endsWith(suffix) && owner(file.slice(0, -suffix.length), ports) === job);
  if (!selected.length) throw new Error(`Empty shard: ${job}`);
  return selected.sort().map(file => `tests/${file}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = shardFiles(process.argv[2], JSON.parse(process.env.PORTS ?? JSON.stringify(PORTS)));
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
