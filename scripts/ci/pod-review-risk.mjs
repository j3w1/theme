#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAW_META_RE = /^:([0-7]{6}) ([0-7]{6}) [0-9a-f]+ [0-9a-f]+ [A-Z]\d*$/;
const PLAIN_DOC_RE = /\.(?:md|txt)$/;
const PROTECTED_DOC_RE = [
  /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/,
  /^(?:agents|spec)\//,
  /^ports\/(?:.+\/)?UPDATE\.md$/,
  /^docs\/(?:release|ci)\.md$/,
];

export function isPlainDocOnlyPath(filePath) {
  if (!filePath || !PLAIN_DOC_RE.test(filePath)) return false;
  return !PROTECTED_DOC_RE.some((pattern) => pattern.test(filePath));
}

export function classifyReviewRisk(base, commit, { cwd = process.cwd(), exec = execFileSync } = {}) {
  try {
    if (typeof base !== "string" || typeof commit !== "string" || !base || !commit) {
      return "review-deep";
    }
    if (base.startsWith("-") || commit.startsWith("-")) {
      return "review-deep";
    }
    const opts = { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 };
    exec("git", ["rev-parse", "--verify", "--quiet", `${base}^{commit}`], opts);
    exec("git", ["rev-parse", "--verify", "--quiet", `${commit}^{commit}`], opts);
    const raw = exec("git", ["diff", "--raw", "--no-renames", "-z", "--ignore-submodules=none", base, commit, "--"], opts);
    if (raw === "") return "review-fast";
    if (!raw.endsWith("\0")) return "review-deep";
    const parts = raw.slice(0, -1).split("\0");
    if (parts.length % 2 !== 0) return "review-deep";
    for (let i = 0; i < parts.length; i += 2) {
      const match = RAW_META_RE.exec(parts[i]);
      if (!match) return "review-deep";
      const [, oldMode, newMode] = match;
      // Allow only regular non-executable files (100644, or 000000 on add/delete); gitlinks (160000), symlinks (120000), and executables stay review-deep.
      if (!["000000", "100644"].includes(oldMode) || !["000000", "100644"].includes(newMode)) {
        return "review-deep";
      }
      if (!isPlainDocOnlyPath(parts[i + 1])) return "review-deep";
    }
    return "review-fast";
  } catch {
    return "review-deep";
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  console.log(classifyReviewRisk(process.argv[2], process.argv[3]));
}
