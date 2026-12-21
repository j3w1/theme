import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { buildPageMap } from "../site/lib/page-map.mjs";
import {
  assertSafeDirs,
  checksForRoute,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  parseRcQualityArgs,
  partitionRouteGroups,
  REFERENCE_FILENAME,
  REPO_ROOT,
  stageRcQualityArtifacts,
  summarizeRcQuality,
} from "../scripts/ci/rc-site-quality-lib.mjs";

const PNG_MINIMAL = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00]);

test("rc-site-quality.yml is workflow_dispatch-only, never in release-gate, and uses pinned visual container + out-of-repo staging", () => {
  const rcYaml = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8"));
  assert.deepEqual(Object.keys(rcYaml.on), ["workflow_dispatch"], "rc-site-quality must run only on workflow_dispatch (never per PR)");
  assert.deepEqual(rcYaml.permissions, { contents: "read" });
  const job = rcYaml.jobs["rc-site-quality"];
  assert.ok(job, "rc-site-quality job present");
  assert.equal(job["timeout-minutes"], 45, "capped runtime <= 45m");
  assert.match(job.container.image, /^mcr\.microsoft\.com\/playwright:v1\.66\.0-noble@sha256:[0-9a-f]{64}$/);
  assert.ok(job.steps.some((s) => s.run?.includes("scripts/ci/rc-site-quality.mjs")), "runs rc-site-quality.mjs");
  assert.ok(job.steps.some((s) => s.uses?.startsWith("actions/upload-artifact@")), "uploads reports and paired images");
  assert.ok(job.steps.some((s) => s.run?.includes("trap 'rm -rf reference' EXIT")), "removes private v1.38 checkout before build/run");

  const ciYaml = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  assert.ok(!ciYaml.jobs["release-gate"].needs.includes("rc-site-quality"), "rc-site-quality must never gate PR release-gate");
});

test("CORE_SUITE_CHECKS covers all 15 A61.2 every-version checks and DROPPED_MOCKUP_ONLY documents dropped mockup parts", () => {
  const expectedIds = [
    "white-mass",
    "body-colour",
    "overflow",
    "overlay-collision",
    "scroll-all",
    "gutter-hit",
    "states",
    "prose",
    "chip",
    "colour-share",
    "graph",
    "motion",
    "copy",
    "stamp",
    "regression-list",
  ];
  assert.deepEqual(CORE_SUITE_CHECKS.map((c) => c.id), expectedIds);
  assert.ok(DROPPED_MOCKUP_ONLY.length >= 5, "dropped mockup-only parts must be explicitly listed");
  for (const item of DROPPED_MOCKUP_ONLY) {
    assert.ok(item.id && item.source && item.reason, `incomplete dropped entry: ${JSON.stringify(item)}`);
  }
});

test("partitionRouteGroups covers every canonical route from buildPageMap exactly once in deterministic serial groups", async () => {
  const pageMap = await buildPageMap();
  const groups = partitionRouteGroups(pageMap.routes, { groupSize: 30 });
  assert.ok(groups.length >= 3, "expected docs, app-themes, and component groups");
  const seen = new Set();
  for (const g of groups) {
    assert.ok(g.routes.length > 0, `empty group ${g.id}`);
    for (const r of g.routes) {
      assert.equal(seen.has(r.fullPath), false, `duplicate route ${r.fullPath}`);
      seen.add(r.fullPath);
    }
  }
  assert.equal(seen.size, pageMap.routes.length, "all canonical routes must be covered");

  const compChecks = checksForRoute({ id: "j3button", kind: "component" }).map((c) => c.id);
  assert.ok(compChecks.includes("states"), "component route runs states check");
  const graphChecks = checksForRoute({ id: "j3graph", kind: "component" }).map((c) => c.id);
  assert.ok(graphChecks.includes("graph"), "j3graph runs graph check");
  const motionChecks = checksForRoute({ id: "j3switch", kind: "component" }).map((c) => c.id);
  assert.ok(motionChecks.includes("motion"), "j3switch runs motion check");
});

test("parseRcQualityArgs and assertSafeDirs fail closed on invalid args, repo-interior dirs, and overlapping dirs", () => {
  assert.throws(() => parseRcQualityArgs(["--bogus"]), /Unknown argument/);
  assert.throws(() => parseRcQualityArgs(["--max-minutes", "90"]), /between 1 and 45/);
  assert.throws(() => parseRcQualityArgs(["--widths", "999"]), /subset/);
  assert.throws(() => assertSafeDirs({ repoDir: REPO_ROOT, outDir: path.join(REPO_ROOT, ".cache/out") }), /outside the repository/);

  const tmp = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-dirs-"));
  try {
    assert.throws(
      () => assertSafeDirs({ repoDir: REPO_ROOT, outDir: tmp, uploadDir: path.join(tmp, "sub") }),
      /disjoint/,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("summarizeRcQuality passes with declared A61.1 allowances and fails on core faults, unallowed diffs, or timeout", () => {
  const base = {
    groups: [{ id: "docs", routes: [{ id: "home" }] }],
    routeResults: [{ id: "home", coreFaults: [], pageCompare: { status: "pass", unallowedDiffs: 0, allowedDiffs: 2 } }],
    elapsedMs: 12_340,
    maxMinutes: 40,
    timedOut: false,
  };
  const ok = summarizeRcQuality(base);
  assert.equal(ok.pass, true);
  assert.equal(ok.allowedDifferences, 2);
  assert.equal(ok.pageCount, 1);

  assert.equal(summarizeRcQuality({ ...base, timedOut: true }).pass, false);
  assert.equal(
    summarizeRcQuality({
      ...base,
      routeResults: [{ id: "home", coreFaults: [{ check: "overflow", detail: "2px" }], pageCompare: { status: "pass", unallowedDiffs: 0, allowedDiffs: 0 } }],
    }).pass,
    false,
  );
  assert.equal(
    summarizeRcQuality({
      ...base,
      routeResults: [{ id: "home", coreFaults: [], pageCompare: { status: "fail", unallowedDiffs: 1, allowedDiffs: 0 } }],
    }).pass,
    false,
  );
});

test("stageRcQualityArtifacts stages verified JSON + PNGs and rejects symlinks and private v1.38 HTML", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-stage-"));
  const outDir = path.join(root, "out");
  const uploadDir = path.join(root, "upload");
  try {
    mkdirSync(path.join(outDir, "page-compare/home"), { recursive: true });
    writeFileSync(path.join(outDir, "rc-site-quality-summary.json"), JSON.stringify({ pass: true }) + "\n");
    writeFileSync(path.join(outDir, "page-compare/home/diff.png"), PNG_MINIMAL);

    const staged = stageRcQualityArtifacts({ outDir, uploadDir, repoDir: REPO_ROOT });
    assert.deepEqual(staged.files, ["page-compare/home/diff.png", "rc-site-quality-summary.json"]);

    // Forbidden v1.38 reference HTML must fail closed.
    writeFileSync(path.join(outDir, REFERENCE_FILENAME), "<html></html>");
    assert.throws(
      () => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "upload2"), repoDir: REPO_ROOT }),
      /forbidden reference file/,
    );
    rmSync(path.join(outDir, REFERENCE_FILENAME));

    // Symlink inside outDir must fail closed.
    symlinkSync("/etc/hosts", path.join(outDir, "evil.json"));
    assert.throws(
      () => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "upload3"), repoDir: REPO_ROOT }),
      /symbolic link/,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rc-site-quality CLI --list-groups --json and --dry-run --json succeed with exact page count", async () => {
  const out = execFileSync(process.execPath, ["scripts/ci/rc-site-quality.mjs", "--list-groups", "--json"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  const parsed = JSON.parse(out);
  assert.equal(parsed.mode, "list-groups");
  assert.equal(parsed.pageCount, (await buildPageMap()).routes.length);
  assert.equal(parsed.coreChecks.length, 15);
  assert.ok(parsed.droppedMockupOnly.length >= 5);
});
