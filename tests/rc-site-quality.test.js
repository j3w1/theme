import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { buildPageMap } from "../site/lib/page-map.mjs";
import { judgePageCaptures } from "../site/lib/page-check.mjs";
import {
  ALLOWED_WIDTHS,
  assertSafeDirs,
  checksForRoute,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  loadAllowancesForRoute,
  parseRcQualityArgs,
  partitionRouteGroups,
  REFERENCE_FILENAME,
  REPO_ROOT,
  selectPlannedGroups,
  stageRcQualityArtifacts,
  summarizeRcQuality,
} from "../scripts/ci/rc-site-quality-lib.mjs";

const PNG_MINIMAL = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00]);

test("rc-site-quality.yml is workflow_dispatch-only, uses bash + dist + allow input, never gates release-gate, and gates upload on staging", () => {
  const rcYaml = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8"));
  assert.deepEqual(Object.keys(rcYaml.on), ["workflow_dispatch"], "rc-site-quality must run only on workflow_dispatch (never per PR)");
  assert.ok("allow" in rcYaml.on.workflow_dispatch.inputs, "workflow_dispatch exposes route allowance input");
  assert.deepEqual(rcYaml.permissions, { contents: "read" });
  const job = rcYaml.jobs["rc-site-quality"];
  assert.ok(job, "rc-site-quality job present");
  assert.equal(job["timeout-minutes"], 45, "capped runtime <= 45m");
  assert.match(job.container.image, /^mcr\.microsoft\.com\/playwright:v1\.66\.0-noble@sha256:[0-9a-f]{64}$/);

  const qualityStep = job.steps.find((s) => s.id === "quality");
  assert.ok(qualityStep, "quality step present");
  assert.equal(qualityStep.shell, "bash", "quality step must explicitly run under bash for array syntax");
  assert.match(qualityStep.run, /--dist dist\b/, "quality step must pass repository-root dist output of pnpm run site:build");
  assert.doesNotMatch(qualityStep.run, /site\/\.vitepress\/dist/, "must not pass wrong site/.vitepress/dist path");
  assert.doesNotMatch(qualityStep.run, /has_artifacts=true/, "has_artifacts must only be emitted by the runner after staging succeeds");

  const uploadStep = job.steps.find((s) => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(uploadStep, "uploads reports and paired images");
  assert.match(uploadStep.if, /steps\.quality\.outputs\.has_artifacts == 'true'/);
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

test("partitionRouteGroups and selectPlannedGroups cover every canonical route and fail closed on unknown filters", async () => {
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

  assert.throws(() => selectPlannedGroups(groups, { groups: ["nonexistent"] }), /Unknown route group/);
  assert.throws(() => selectPlannedGroups(groups, { routes: ["home", "typo-route"] }), /Unknown route filter/);
  const onlyHome = selectPlannedGroups(groups, { routes: ["home"] });
  assert.equal(onlyHome.length, 1);
  assert.equal(onlyHome[0].routes.length, 1);

  assert.ok(checksForRoute({ id: "j3button", kind: "component" }).some((c) => c.id === "states"));
  assert.ok(checksForRoute({ id: "j3graph", kind: "component" }).some((c) => c.id === "graph"));
  assert.ok(checksForRoute({ id: "j3switch", kind: "component" }).some((c) => c.id === "motion"));
});

test("parseRcQualityArgs enforces strict CLI contract and shared P5 width contract", () => {
  assert.ok(ALLOWED_WIDTHS.includes(1600), "supports P5 width 1600");
  assert.ok(!ALLOWED_WIDTHS.includes(360), "rejects unsupported page-check width 360");
  assert.deepEqual(parseRcQualityArgs(["--widths", "1600,1440"]).widths, [1600, 1440]);
  assert.throws(() => parseRcQualityArgs(["--widths", "360"]), /subset/);
  assert.throws(() => parseRcQualityArgs(["--bogus"]), /Unknown argument/);
  assert.throws(() => parseRcQualityArgs(["--groups", "docs", "--groups", "docs"]), /Duplicate argument/);
  assert.throws(() => parseRcQualityArgs(["--groups", "docs,"]), /empty list item/);
  assert.throws(() => parseRcQualityArgs(["--max-minutes", "0.5"]), /integer between 1 and 45/);
  assert.throws(() => parseRcQualityArgs(["--max-minutes", "90"]), /integer between 1 and 45/);
  assert.throws(() => parseRcQualityArgs(["--list-groups", "--dry-run"]), /mutually exclusive/);
});

test("assertSafeDirs rejects repo-interior, repo-enclosing, overlapping, and symlinked roots", () => {
  assert.throws(() => assertSafeDirs({ repoDir: REPO_ROOT, outDir: path.join(REPO_ROOT, ".cache/out") }), /disjoint from and outside/);
  assert.throws(() => assertSafeDirs({ repoDir: REPO_ROOT, outDir: path.dirname(REPO_ROOT) }), /disjoint from and outside/);

  const tmp = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-dirs-"));
  try {
    assert.throws(() => assertSafeDirs({ repoDir: REPO_ROOT, outDir: tmp, uploadDir: path.join(tmp, "sub") }), /disjoint/);
    const link = path.join(tmp, "link-out");
    symlinkSync(tmp, link);
    assert.throws(() => assertSafeDirs({ repoDir: REPO_ROOT, outDir: link }), /symbolic link/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("loadAllowancesForRoute isolates route-specific entries from directory or route-keyed JSON", () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-allow-"));
  try {
    const file = path.join(tmp, "allow.json");
    writeFileSync(file, JSON.stringify({ home: [{ id: "a1", ruling: "A61" }], j3button: [{ id: "b1", ruling: "A61" }] }));
    assert.equal(loadAllowancesForRoute(file, { id: "home", fullPath: "/theme/", path: "/" }).length, 1);
    assert.equal(loadAllowancesForRoute(file, { id: "introduction", fullPath: "/theme/introduction/", path: "/introduction/" }).length, 0);

    const dir = path.join(tmp, "by-route");
    mkdirSync(dir);
    writeFileSync(path.join(dir, "home.json"), JSON.stringify([{ id: "dir-a1", ruling: "A61" }]));
    assert.equal(loadAllowancesForRoute(dir, { id: "home", fullPath: "/theme/", path: "/" })[0].id, "dir-a1");
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("summarizeRcQuality consumes real judgePageCaptures verdicts and enforces complete unique planned routes", () => {
  const routeEntry = { id: "home", path: "/", fullPath: "/theme/", status: "no-v138-reference", noV138Reason: "test" };
  const realVerdict = judgePageCaptures({ routeEntry, captures: [] });
  assert.equal(realVerdict.pass, true);
  assert.equal(realVerdict.status, "no-v138-reference");

  const planned = [{ id: "home" }];
  const ok = summarizeRcQuality({
    groups: [{ id: "docs", routes: planned }],
    plannedRoutes: planned,
    routeResults: [{ id: "home", coreFaults: [], pageCompare: realVerdict }],
    elapsedMs: 5_000,
    maxMinutes: 40,
    timedOut: false,
  });
  assert.equal(ok.pass, true);
  assert.equal(ok.missingRoutes.length, 0);

  // Missing planned route fails closed.
  const missing = summarizeRcQuality({
    groups: [{ id: "docs", routes: [{ id: "home" }, { id: "introduction" }] }],
    plannedRoutes: [{ id: "home" }, { id: "introduction" }],
    routeResults: [{ id: "home", coreFaults: [], pageCompare: realVerdict }],
    elapsedMs: 5_000,
    maxMinutes: 40,
    timedOut: false,
  });
  assert.equal(missing.pass, false);
  assert.deepEqual(missing.missingRoutes, ["introduction"]);

  // Stale allowance / fail verdict with 0 unexpected diffs still fails closed.
  const staleFail = summarizeRcQuality({
    groups: [{ id: "docs", routes: planned }],
    plannedRoutes: planned,
    routeResults: [{ id: "home", coreFaults: [], pageCompare: { pass: false, status: "fail", problems: [], stale: ["old-entry"], captures: [] } }],
    elapsedMs: 5_000,
    maxMinutes: 40,
    timedOut: false,
  });
  assert.equal(staleFail.pass, false);
  assert.equal(staleFail.staleAllowances, 1);
});

test("stageRcQualityArtifacts stages complete verified reports + paired PNGs and rejects partial, unexpected, HTML-bearing, or symlinked files", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-stage-"));
  const outDir = path.join(root, "out");
  const uploadDir = path.join(root, "upload");
  try {
    mkdirSync(path.join(outDir, "page-compare/home-w1440"), { recursive: true });
    writeFileSync(path.join(outDir, "rc-site-quality-summary.json"), JSON.stringify({ pass: true }) + "\n");
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ routes: [] }) + "\n");
    writeFileSync(path.join(outDir, "page-compare-report.json"), JSON.stringify({ routes: [] }) + "\n");
    writeFileSync(path.join(outDir, "dropped-mockup-checks.json"), JSON.stringify({ dropped: [] }) + "\n");
    writeFileSync(path.join(outDir, "page-compare/home-w1440/v138.png"), PNG_MINIMAL);
    writeFileSync(path.join(outDir, "page-compare/home-w1440/site.png"), PNG_MINIMAL);
    writeFileSync(path.join(outDir, "page-compare/home-w1440/diff.png"), PNG_MINIMAL);

    const staged = stageRcQualityArtifacts({ outDir, uploadDir, repoDir: REPO_ROOT });
    assert.equal(staged.files.length, 7);

    // Non-empty uploadDir must fail closed.
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir, repoDir: REPO_ROOT }), /must be empty/);

    // Incomplete paired image set (missing site.png) must fail closed.
    rmSync(path.join(outDir, "page-compare/home-w1440/site.png"));
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u2"), repoDir: REPO_ROOT }), /Incomplete paired image set/);
    writeFileSync(path.join(outDir, "page-compare/home-w1440/site.png"), PNG_MINIMAL);

    // Raw HTML markup inside JSON report must fail closed.
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ leaked: "<!doctype html><html></html>" }));
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u3"), repoDir: REPO_ROOT }), /raw HTML markup/);
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ routes: [] }));

    // Private v1.38 reference HTML must fail closed.
    writeFileSync(path.join(outDir, REFERENCE_FILENAME), "<html></html>");
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u4"), repoDir: REPO_ROOT }), /forbidden reference file/);
    rmSync(path.join(outDir, REFERENCE_FILENAME));

    // Symlink inside outDir must fail closed.
    symlinkSync("/etc/hosts", path.join(outDir, "evil.json"));
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u5"), repoDir: REPO_ROOT }), /symbolic link/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rc-site-quality CLI --list-groups --json and --dry-run --json both succeed with exact page count", async () => {
  const expectedCount = (await buildPageMap()).routes.length;
  for (const mode of ["list-groups", "dry-run"]) {
    const out = execFileSync(process.execPath, ["scripts/ci/rc-site-quality.mjs", `--${mode}`, "--json"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    const parsed = JSON.parse(out);
    assert.equal(parsed.mode, mode);
    assert.equal(parsed.pageCount, expectedCount);
    assert.equal(parsed.coreChecks.length, 15);
    assert.ok(parsed.droppedMockupOnly.length >= 5);
  }
});
