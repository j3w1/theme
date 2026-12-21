import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PNG } from "pngjs";
import { parse as parseYaml } from "yaml";
import { buildPageMap } from "../site/lib/page-map.mjs";
import { judgePageCaptures } from "../site/lib/page-check.mjs";
import { diffImages } from "../scripts/tooling/page-check.mjs";
import {
  ALLOWED_WIDTHS,
  assertSafeDirs,
  buildMappedPageCapture,
  checksForRoute,
  CORE_SUITE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  loadApprovedTokenHexes,
  loadRouteAllowanceIndex,
  MAX_ALLOWED_MINUTES,
  parseRcQualityArgs,
  partitionRouteGroups,
  REFERENCE_FILENAME,
  REPO_ROOT,
  selectPlannedGroups,
  stageRcQualityArtifacts,
  summarizeRcQuality,
} from "../scripts/ci/rc-site-quality-lib.mjs";

function makeSolidPng(r, g, b, { width = 20, height = 20, singlePixelDelta = 0 } = {}) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) {
    png.data[i] = r;
    png.data[i + 1] = g;
    png.data[i + 2] = b;
    png.data[i + 3] = 255;
  }
  if (singlePixelDelta) {
    png.data[0] = Math.min(255, r + singlePixelDelta);
  }
  return PNG.sync.write(png);
}

const PNG_BLACK = makeSolidPng(0, 0, 0);
const PNG_NEAR_BLACK = makeSolidPng(0, 0, 0, { singlePixelDelta: 1 });
const PNG_RED = makeSolidPng(200, 26, 26);

test("rc-site-quality.yml restricts temporary PR acceptance, uses bash and root dist, and never gates release-gate", () => {
  const rcYaml = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8"));
  assert.deepEqual(Object.keys(rcYaml.on), ["pull_request", "workflow_dispatch"]);
  assert.deepEqual(rcYaml.on.pull_request.branches, ["v5"]);
  assert.ok("allow" in rcYaml.on.workflow_dispatch.inputs, "workflow_dispatch exposes route allowance input");
  assert.equal(Number(rcYaml.on.workflow_dispatch.inputs.max_minutes.default), 30, "default runner budget leaves setup/upload headroom under 45m");
  assert.deepEqual(rcYaml.permissions, { contents: "read" });
  const job = rcYaml.jobs["rc-site-quality"];
  assert.ok(job, "rc-site-quality job present");
  assert.match(job.if, /github.event.pull_request.head.repo.full_name == github.repository/);
  assert.match(job.if, /github.head_ref == 'theme5\/rc-368-site-quality'/);
  assert.equal(job["timeout-minutes"], 45, "capped runtime <= 45m");
  assert.match(job.container.image, /^mcr\.microsoft\.com\/playwright:v1\.66\.0-noble@sha256:[0-9a-f]{64}$/);

  const checkoutStep = job.steps.find((s) => s.uses?.startsWith("actions/checkout@") && s.with?.ref);
  assert.equal(checkoutStep.with.ref, "${{ github.event.pull_request.head.sha || github.sha }}");

  const qualityStep = job.steps.find((s) => s.id === "quality");
  assert.ok(qualityStep, "quality step present");
  assert.equal(qualityStep.shell, "bash", "quality step must explicitly run under bash for array syntax");
  assert.match(qualityStep.run, /--dist dist\b/, "quality step must pass repository-root dist output of pnpm run site:build");
  assert.doesNotMatch(qualityStep.run, /site\/\.vitepress\/dist/, "must not pass wrong site/.vitepress/dist path");
  assert.doesNotMatch(qualityStep.run, /has_artifacts=true/, "has_artifacts must only be emitted by the runner after staging succeeds");

  const uploadStep = job.steps.find((s) => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(uploadStep, "uploads reports, candidate images and diffs");
  assert.match(uploadStep.if, /steps\.quality\.outputs\.has_artifacts == 'true'/);
  assert.ok(job.steps.some((s) => s.run?.includes("trap 'rm -rf reference' EXIT")), "removes private v1.38 checkout before build/run");

  const ciYaml = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  assert.ok(!ciYaml.jobs["release-gate"].needs.includes("rc-site-quality"), "rc-site-quality must never gate PR release-gate");
});

test("loadApprovedTokenHexes reads real checked-in tokens/*.tokens.json without ENOENT", () => {
  const hexes = loadApprovedTokenHexes(REPO_ROOT);
  assert.ok(hexes.length >= 20, `expected >= 20 approved token hexes, got ${hexes.length}`);
  assert.ok(hexes.includes("#7d1310"), "includes primary action red");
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

test("parseRcQualityArgs enforces strict CLI contract, rejects duplicates and unsupported widths, and caps max-minutes at 35", () => {
  assert.equal(MAX_ALLOWED_MINUTES, 35);
  assert.ok(ALLOWED_WIDTHS.includes(1600), "supports P5 width 1600");
  assert.ok(!ALLOWED_WIDTHS.includes(360), "rejects unsupported page-check width 360");
  assert.deepEqual(parseRcQualityArgs(["--widths", "1600,1440"]).widths, [1600, 1440]);
  assert.equal(parseRcQualityArgs(["--private-images"]).privateImages, true);
  assert.throws(() => parseRcQualityArgs(["--private-images", "--upload-dir", "/tmp/upload"]), /cannot be combined/);
  assert.throws(() => parseRcQualityArgs(["--widths", "1440,1440"]), /duplicate item/);
  assert.throws(() => parseRcQualityArgs(["--widths", "1440.0"]), /is not in/);
  assert.throws(() => parseRcQualityArgs(["--widths", "360"]), /is not in/);
  assert.throws(() => parseRcQualityArgs(["--groups", "docs,docs"]), /duplicate item/);
  assert.throws(() => parseRcQualityArgs(["--bogus"]), /Unknown argument/);
  assert.throws(() => parseRcQualityArgs(["--groups", "docs", "--groups", "docs"]), /Duplicate argument/);
  assert.throws(() => parseRcQualityArgs(["--groups", "docs,"]), /empty list item/);
  assert.throws(() => parseRcQualityArgs(["--max-minutes", "0.5"]), /integer between 1 and 35/);
  assert.throws(() => parseRcQualityArgs(["--max-minutes", "40"]), /integer between 1 and 35/);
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

test("loadRouteAllowanceIndex confines path inside repo and rejects unknown route keys", async () => {
  const routes = (await buildPageMap()).routes;
  const external = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-ext-"));
  const fakeRepo = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-repo-"));
  try {
    const extFile = path.join(external, "allow.json");
    writeFileSync(extFile, JSON.stringify({ home: [] }));
    assert.throws(() => loadRouteAllowanceIndex(extFile, routes, { repoDir: fakeRepo }), /must be inside the repository/);

    const okFile = path.join(fakeRepo, "allow.json");
    writeFileSync(okFile, JSON.stringify({ home: [{ id: "h1", ruling: "A61" }] }));
    const idx = loadRouteAllowanceIndex("allow.json", routes, { repoDir: fakeRepo });
    assert.equal(idx.get("home").length, 1);

    const badFile = path.join(fakeRepo, "bad-allow.json");
    writeFileSync(badFile, JSON.stringify({ "typo-route": [] }));
    assert.throws(() => loadRouteAllowanceIndex("bad-allow.json", routes, { repoDir: fakeRepo }), /Unknown route key/);
  } finally {
    rmSync(external, { recursive: true, force: true });
    rmSync(fakeRepo, { recursive: true, force: true });
  }
});

test("buildMappedPageCapture + real judgePageCaptures handles exact pass, raster-only pass, unexpected diff fail, and empty plan refusal", async () => {
  const pageMap = await buildPageMap();
  const homeRoute = pageMap.routes.find((r) => r.id === "home");
  assert.equal(homeRoute.status, "mapped");
  const profile = { width: 1440, dpr: 1, scale: 1, touch: false };
  const baseValues = { root: { color: "rgb(244, 238, 238)" } };
  const baseRects = { root: { x: 0, y: 0, width: 1440, height: 900 } };

  // 1. Exact pixel match -> pass.
  const exactDiff = diffImages(PNG_BLACK, PNG_BLACK, { PNG });
  const exactCap = buildMappedPageCapture({
    profile,
    v138Values: baseValues,
    siteValues: baseValues,
    v138Rects: baseRects,
    siteRects: baseRects,
    diff: exactDiff,
    v138Sha256: createHash("sha256").update(PNG_BLACK).digest("hex"),
    kitSha256: createHash("sha256").update(PNG_BLACK).digest("hex"),
  });
  const exactVerdict = judgePageCaptures({ routeEntry: homeRoute, captures: [exactCap], statesRun: ["page"] });
  assert.equal(exactVerdict.pass, true);
  assert.equal(
    summarizeRcQuality({
      groups: [{ id: "docs", routes: [homeRoute] }],
      plannedRoutes: [homeRoute],
      routeResults: [{ id: "home", coreFaults: [], pageCompare: exactVerdict }],
      elapsedMs: 1000,
      maxMinutes: 30,
    }).pass,
    true,
  );

  // 2. Minor raster-only diff (same values/rects, delta 1) -> status raster-only, pass=true.
  const rasterDiff = diffImages(PNG_BLACK, PNG_NEAR_BLACK, { PNG });
  const rasterCap = buildMappedPageCapture({
    profile,
    v138Values: baseValues,
    siteValues: baseValues,
    v138Rects: baseRects,
    siteRects: baseRects,
    diff: rasterDiff,
    v138Sha256: createHash("sha256").update(PNG_BLACK).digest("hex"),
    kitSha256: createHash("sha256").update(PNG_NEAR_BLACK).digest("hex"),
  });
  const rasterVerdict = judgePageCaptures({ routeEntry: homeRoute, captures: [rasterCap], statesRun: ["page"] });
  assert.equal(rasterVerdict.pass, true);
  assert.equal(
    summarizeRcQuality({
      groups: [{ id: "docs", routes: [homeRoute] }],
      plannedRoutes: [homeRoute],
      routeResults: [{ id: "home", coreFaults: [], pageCompare: rasterVerdict }],
      elapsedMs: 1000,
      maxMinutes: 30,
    }).pass,
    true,
  );

  // 3. Value difference -> unexpected diff -> fail.
  const badDiff = diffImages(PNG_BLACK, PNG_RED, { PNG });
  const badCap = buildMappedPageCapture({
    profile,
    v138Values: baseValues,
    siteValues: { root: { color: "rgb(200, 26, 26)" } },
    v138Rects: baseRects,
    siteRects: baseRects,
    diff: badDiff,
    v138Sha256: createHash("sha256").update(PNG_BLACK).digest("hex"),
    kitSha256: createHash("sha256").update(PNG_RED).digest("hex"),
  });
  const badVerdict = judgePageCaptures({ routeEntry: homeRoute, captures: [badCap], statesRun: ["page"] });
  assert.equal(badVerdict.pass, false);
  assert.equal(
    summarizeRcQuality({
      groups: [{ id: "docs", routes: [homeRoute] }],
      plannedRoutes: [homeRoute],
      routeResults: [{ id: "home", coreFaults: [], pageCompare: badVerdict }],
      elapsedMs: 1000,
      maxMinutes: 30,
    }).pass,
    false,
  );

  // 4. Empty plannedRoutes must throw.
  assert.throws(
    () => summarizeRcQuality({ groups: [], plannedRoutes: [], routeResults: [], elapsedMs: 100, maxMinutes: 30 }),
    /non-empty plannedRoutes/,
  );
});

test("stageRcQualityArtifacts decodes real PNGs, rejects unicode-escaped HTML in JSON, and cross-checks reported diff image sets", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-stage-"));
  const outDir = path.join(root, "out");
  const uploadDir = path.join(root, "upload");
  try {
    mkdirSync(path.join(outDir, "page-compare/home-w1440"), { recursive: true });
    writeFileSync(path.join(outDir, "rc-site-quality-summary.json"), JSON.stringify({ pass: true }) + "\n");
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ routes: [] }) + "\n");
    writeFileSync(
      path.join(outDir, "page-compare-report.json"),
      JSON.stringify({ routes: [{ id: "home", pageCompare: { captures: [{ profile: { width: 1440 }, pixels: { changed: 4 } }] } }] }) + "\n",
    );
    writeFileSync(path.join(outDir, "dropped-mockup-checks.json"), JSON.stringify({ dropped: [] }) + "\n");
    writeFileSync(path.join(outDir, "page-compare/home-w1440/site.png"), PNG_RED);
    writeFileSync(path.join(outDir, "page-compare/home-w1440/diff.png"), PNG_RED);

    const staged = stageRcQualityArtifacts({ outDir, uploadDir, repoDir: REPO_ROOT });
    assert.equal(staged.files.length, 6);

    const rawCapture = path.join(outDir, "page-compare/home-w1440/v138.png");
    writeFileSync(rawCapture, PNG_BLACK);
    assert.throws(
      () => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "raw-capture"), repoDir: REPO_ROOT }),
      /Unexpected file.*v138\.png/,
    );
    rmSync(rawCapture);

    // Fake 12-byte magic-only PNG must be rejected by real PNG decoder.
    writeFileSync(path.join(outDir, "page-compare/home-w1440/diff.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u2"), repoDir: REPO_ROOT }));
    writeFileSync(path.join(outDir, "page-compare/home-w1440/diff.png"), PNG_RED);

    // Unicode-escaped HTML inside JSON must be rejected after JSON.parse.
    writeFileSync(path.join(outDir, "core-suite-report.json"), '{"leaked":"\\u003c!doctype html\\u003e\\u003chtml\\u003e"}');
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
