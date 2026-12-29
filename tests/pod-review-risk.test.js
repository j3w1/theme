import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { classifyReviewRisk } from "../scripts/ci/pod-review-risk.mjs";

const scriptPath = path.resolve("scripts/ci/pod-review-risk.mjs");

test(".pod/config.yaml configures required review, merge, release-gate, and pod-review-risk.mjs", () => {
  const cfg = parseYaml(readFileSync(".pod/config.yaml", "utf8"));
  assert.equal(cfg.schema, "pod-project/v1");
  assert.equal(cfg.review, "required");
  assert.equal(cfg.merge_method, "merge");
  assert.deepEqual(cfg.required_checks, ["release-gate"]);
  assert.equal(cfg.review_risk, 'node scripts/ci/pod-review-risk.mjs "$POD_BASE" "$POD_COMMIT"');
  assert.ok(cfg.review_risk.length < 300);
});

test("pod-review-risk classifies plain docs as review-fast and protected docs, code, gitlinks, and errors as review-deep", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-pod-risk-"));
  const git = (...args) => execFileSync("git", args, { cwd: tmpDir, encoding: "utf8" }).trim();
  const runCli = (base, commit) => {
    const res = spawnSync(process.execPath, [scriptPath, base, commit], { cwd: tmpDir, encoding: "utf8" });
    assert.equal(res.status, 0, `unexpected exit ${res.status}: ${res.stderr}`);
    return res.stdout.trim();
  };
  try {
    git("init", "-q");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    writeFileSync(path.join(tmpDir, "README.md"), "base\n");
    git("add", "README.md");
    git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");

    const cases = [
      ["docs/release-notes/v5.5.0.md", "review-fast"],
      ["notes.txt", "review-fast"],
      ["AGENTS.md", "review-deep"],
      ["packages/ui/AGENTS.md", "review-deep"],
      ["CLAUDE.md", "review-deep"],
      ["ports/orca/CLAUDE.md", "review-deep"],
      ["agents/consume.md", "review-deep"],
      ["spec/identity.md", "review-deep"],
      ["ports/windows/UPDATE.md", "review-deep"],
      ["ports/UPDATE.md", "review-deep"],
      ["docs/release.md", "review-deep"],
      ["docs/ci.md", "review-deep"],
      ["scripts/generate.mjs", "review-deep"],
    ];

    for (const [rel, expected] of cases) {
      git("checkout", "-qf", base);
      const target = path.join(tmpDir, rel);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, "changed\n");
      git("add", rel);
      git("commit", "-qm", `change ${rel}`);
      const commit = git("rev-parse", "HEAD");
      assert.equal(classifyReviewRisk(base, commit, { cwd: tmpDir }), expected, `API mismatch for ${rel}`);
      assert.equal(runCli(base, commit), expected, `CLI mismatch for ${rel}`);
    }

    // Regression for a1.1: mode 160000 gitlink with .md or .txt suffix must stay review-deep (add, update, remove).
    for (const gitlinkPath of ["vendor/notes.md", "vendor/notes.txt"]) {
      git("checkout", "-qf", base);
      git("update-index", "--add", "--cacheinfo", `160000,${base},${gitlinkPath}`);
      git("commit", "-qm", `add gitlink ${gitlinkPath}`);
      const added = git("rev-parse", "HEAD");
      assert.equal(runCli(base, added), "review-deep", `adding gitlink ${gitlinkPath} must be review-deep`);

      git("rm", "--cached", gitlinkPath);
      git("commit", "-qm", `remove gitlink ${gitlinkPath}`);
      const removed = git("rev-parse", "HEAD");
      assert.equal(runCli(added, removed), "review-deep", `removing gitlink ${gitlinkPath} must be review-deep`);
    }

    // Regression for a1.2 and error fail-closed cases.
    git("checkout", "-qf", base);
    assert.equal(runCli("--cached", "HEAD"), "review-deep");
    assert.equal(runCli(base, "--cached"), "review-deep");
    assert.equal(runCli("deadbeef", "HEAD"), "review-deep");
    assert.equal(runCli("", "HEAD"), "review-deep");
    assert.equal(classifyReviewRisk(undefined, "HEAD", { cwd: tmpDir }), "review-deep");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
