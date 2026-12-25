import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { PNG } from "pngjs";
import { parse as parseYaml } from "yaml";
import { buildPageMap } from "../site/lib/page-map.mjs";
import { judgePageCaptures, v138OnlyPart } from "../site/lib/page-check.mjs";
import { diffImages } from "../scripts/tooling/page-check.mjs";
import { profileName } from "../scripts/tooling/parity-lib.mjs";
import { MOTION_POPUPS, MOTION_ROOTS, reportJson, runRcSiteQuality } from "../scripts/ci/rc-site-quality.mjs";
import {
  ALLOWED_WIDTHS,
  assertSafeDirs,
  buildMappedPageCapture,
  checksForRoute,
  coarseDiff,
  CORE_SUITE_CHECKS,
  idleFaults,
  WHOLE_PAGE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  loadApprovedTokenHexes,
  loadRouteAllowanceIndex,
  MAX_ALLOWED_MINUTES,
  parseRcQualityArgs,
  publicPageCompare,
  publicProbe,
  partitionRouteGroups,
  REFERENCE_FILENAME,
  repeatPicture,
  REPO_ROOT,
  ROLE_INKS,
  selectPlannedGroups,
  shardGroups,
  stageRcQualityArtifacts,
  summarizeRcQuality,
  viewNameOf,
} from "../scripts/ci/rc-site-quality-lib.mjs";
import { closeRun, describeRepeats, MAX_REPEATED_VIEWS } from "../scripts/ci/rc-site-quality-repeats.mjs";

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

test("rc-site-quality.yml runs only on demand, uses bash and root dist, and never gates release-gate", () => {
  const rcYaml = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8"));
  assert.deepEqual(Object.keys(rcYaml.on), ["workflow_dispatch"]);
  assert.ok("allow" in rcYaml.on.workflow_dispatch.inputs, "workflow_dispatch exposes route allowance input");
  assert.equal(Number(rcYaml.on.workflow_dispatch.inputs.max_minutes.default), 30, "default runner budget leaves setup/upload headroom under 45m");
  assert.deepEqual(rcYaml.permissions, { contents: "read" });
  const job = rcYaml.jobs["rc-site-quality"];
  assert.ok(job, "rc-site-quality job present");
  assert.equal(job["timeout-minutes"], 45, "capped runtime <= 45m");
  assert.match(job.container.image, /^mcr\.microsoft\.com\/playwright:v1\.66\.0-noble@sha256:[0-9a-f]{64}$/);

  const checkoutStep = job.steps.find((s) => s.uses?.startsWith("actions/checkout@") && s.with?.ref);
  assert.equal(checkoutStep.with.ref, "${{ github.sha }}");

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

test("the whole-page checks run on every route, next to the mockup suite", () => {
  const ids = ["axe", "reflow", "page-motion"];
  assert.deepEqual(WHOLE_PAGE_CHECKS.map((c) => c.id), ids);
  for (const route of [{ id: "home", kind: "doc" }, { id: "j3button", kind: "component" }, { id: "app-windows", kind: "app-theme" }]) {
    const own = checksForRoute(route).map((c) => c.id);
    assert.deepEqual(own.filter((id) => ids.includes(id)), ids, route.id);
    assert.equal(new Set(own).size, own.length);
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

test("the shards of the workflow hold every planned route exactly once", async () => {
  const { strategy, steps } = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8")).jobs["rc-site-quality"];
  const total = strategy.matrix.shard.length;
  assert.deepEqual(strategy.matrix.shard, Array.from({ length: total }, (_, i) => i + 1));
  assert.equal(strategy["fail-fast"], false);
  assert.equal(steps.find((s) => s.id === "quality").env.RC_QUALITY_SHARD, "${{ matrix.shard }}/${{ strategy.job-total }}");
  const { routes } = await buildPageMap();
  const groups = partitionRouteGroups(routes, { groupSize: 30 });
  const parts = strategy.matrix.shard.map((index) => shardGroups(groups, { index, total }).flatMap((g) => g.routes.map((r) => r.id)));
  assert.deepEqual(parts.flat().sort(), routes.map((r) => r.id).sort());
  assert.ok(Math.max(...parts.map((p) => p.length)) - Math.min(...parts.map((p) => p.length)) <= 1);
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
  assert.deepEqual(parseRcQualityArgs(["--shard", "2/6"]).shard, { index: 2, total: 6 });
  for (const bad of ["7/6", "0/6", "2", "1/0"]) assert.throws(() => parseRcQualityArgs(["--shard", bad]), /must be I\/N/);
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

    mkdirSync(path.join(fakeRepo, "pages"));
    writeFileSync(path.join(fakeRepo, "pages", "home.json"), JSON.stringify([{ id: "h2", ruling: "A61" }]));
    writeFileSync(path.join(fakeRepo, "pages", "_frame.json"), JSON.stringify([{ id: "mark" }]));
    assert.deepEqual([...loadRouteAllowanceIndex("pages", routes, { repoDir: fakeRepo }).keys()], ["home"]);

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

test("v1.38's own values reach the report without its words", () => {
  const own = publicProbe({
    faults: [{ check: "white-mass", width: 412, detail: '240x240 window light share 57.1% (> 35%) at 480,200: ["Private words"]' }],
    metrics: { maxLightWindowShare: 0.571, list: ["Private words"] },
  });
  assert.deepEqual(own, { faults: [{ check: "white-mass", detail: "240x240 window light share 57.1% (> 35%) at 480,200" }], metrics: { maxLightWindowShare: 0.571 } });
});

test("a page compare names no heading that only v1.38 has, and keeps the names of shared ones", () => {
  const absent = { part: "section:private", property: "present", v138: "yes", kit: "no" };
  const shared = { part: "section:private-too", property: "height", v138: 10, kit: 12, delta: 2 };
  const own = publicPageCompare({ problems: ["section:private is missing"], captures: [{ differences: [absent], rectDeltas: [absent, shared] }] });
  assert.deepEqual(own.problems, ["v138-only:1 is missing"]);
  assert.deepEqual(own.captures[0].differences, [{ ...absent, part: "v138-only:1" }]);
  assert.deepEqual(own.captures[0].rectDeltas, [{ ...absent, part: "v138-only:1" }, shared]);
});

test("the public diff picture fills whole blocks and keeps the unchanged ones", () => {
  const image = new PNG({ width: 40, height: 20 });
  image.data.fill(255);
  for (let o = 0; o < image.data.length; o += 4) image.data.set([9, 9, 9, 255], o);
  image.data.set([255, 0, 255, 255], (3 * 40 + 5) * 4);
  const out = PNG.sync.read(coarseDiff(PNG.sync.write(image), { PNG }));
  const at = (x, y) => [...out.data.subarray((y * 40 + x) * 4, (y * 40 + x) * 4 + 3)];
  for (const [x, y] of [[0, 0], [15, 15], [5, 3]]) assert.deepEqual(at(x, y), [255, 0, 255]);
  for (const [x, y] of [[16, 0], [0, 16], [39, 19]]) assert.deepEqual(at(x, y), [9, 9, 9]);
});

test("a check that finds nothing on a page it must cover is a fault", () => {
  const route = { id: "j3pricechart", kind: "component" };
  const all = new Set(checksForRoute(route).map(({ id }) => id));
  assert.deepEqual(idleFaults(route, all), []);
  assert.deepEqual(idleFaults(route, new Set([...all].filter((id) => !["stamp", "colour-share", "scroll-all"].includes(id)))).map(({ check }) => check), ["colour-share", "stamp"]);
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

    // The same width with touch has its own picture directory, and one under the wrong name is still refused.
    const report = path.join(outDir, "page-compare-report.json");
    const mouseOnly = readFileSync(report, "utf8");
    const phone = { width: 412, touch: true };
    const touchDir = path.join(outDir, "page-compare", `home-${viewNameOf(phone)}`);
    assert.equal(path.basename(touchDir), "home-w412-touch");
    mkdirSync(touchDir);
    for (const name of ["site.png", "diff.png"]) writeFileSync(path.join(touchDir, name), PNG_RED);
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "touch-unknown"), repoDir: REPO_ROOT }), /Unreferenced image directory.*w412-touch/);
    const captures = [{ profile: { width: 1440 }, pixels: { changed: 4 } }, { profile: phone, pixels: { changed: 4 } }];
    writeFileSync(report, JSON.stringify({ routes: [{ id: "home", pageCompare: { captures } }] }) + "\n");
    assert.equal(stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "touch"), repoDir: REPO_ROOT }).files.length, 8);
    rmSync(touchDir, { recursive: true });
    writeFileSync(report, mouseOnly);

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
    assert.equal(parsed.wholePageChecks.length, 3);
    assert.ok(parsed.droppedMockupOnly.length >= 5);
  }
});

test("every kit class the probes select is rendered by packages/ui/src", () => {
  const read = (dir) =>
    readdirSync(dir, { withFileTypes: true, recursive: true })
      .filter((e) => e.isFile() && /\.(vue|ts)$/.test(e.name))
      .map((e) => readFileSync(path.join(e.parentPath, e.name), "utf8"))
      .join("\n");
  const source = read(path.join(REPO_ROOT, "packages/ui/src"));
  // The terminal joins its tone classes from one list, so their full names stand nowhere in the source.
  const tones = source.match(/TERMINAL_TONES[^=]*= new Set\(\[([^\]]*)\]/)[1].match(/[a-z]+/g);
  const kit = `${source} ${tones.map((tone) => `"j3-terminal-t-${tone}"`).join(" ")}`;
  const runner = readFileSync(path.join(REPO_ROOT, "scripts/ci/rc-site-quality.mjs"), "utf8");
  const probes = runner.slice(runner.indexOf("export async function runCoreSuiteProbes"), runner.indexOf("export async function runRcSiteQuality"));
  const classes = new Set([...`${probes} ${MOTION_ROOTS} ${JSON.stringify(MOTION_POPUPS)}`.matchAll(/\.(j3-[a-z][a-z0-9-]*)/g)].map((m) => m[1]));
  assert.ok(classes.size > 20, "the scan found the probe selectors");
  const missing = [...classes].filter((c) => !new RegExp(`["'\\s.\`]${c}(?![a-z0-9-])`).test(kit));
  assert.deepEqual(missing, []);
});

test("no string in a report can hold markup that staging refuses", () => {
  const text = reportJson({ routes: [{ coreFaults: [{ detail: 'bad ink: "<html lang>"' }], problems: ["<!doctype html>"], width: 412 }] });
  assert.doesNotMatch(text, /</);
  assert.equal(JSON.parse(text).routes[0].width, 412);
});

test("role inks are the approved v5 text tokens", () => {
  const css = readFileSync(path.join(REPO_ROOT, "exports/tokens.css"), "utf8");
  const ink = (name) => css.match(new RegExp(`--color-v5-${name}:\\s*(#[0-9a-f]{6})`))?.[1];
  assert.deepEqual(ROLE_INKS.bodyInks, [ink("text"), ink("muted"), ink("subtle")]);
  assert.equal(ROLE_INKS.headingInk, ink("heading"));
  assert.equal(ROLE_INKS.linkInk, ink("link"));
});

test("a declared allowance passes the real judge and is counted; without it the same capture fails", async () => {
  const homeRoute = (await buildPageMap()).routes.find((r) => r.id === "home");
  const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
  const rects = { root: { x: 0, y: 0, width: 1440, height: 900 } };
  const cap = () =>
    buildMappedPageCapture({
      profile: { width: 1440, dpr: 1, scale: 1, touch: false },
      v138Values: { root: { color: "rgb(244, 238, 238)" } },
      siteValues: { root: { color: "rgb(200, 26, 26)" } },
      v138Rects: rects,
      siteRects: rects,
      diff: diffImages(PNG_BLACK, PNG_RED, { PNG }),
      v138Sha256: sha(PNG_BLACK),
      kitSha256: sha(PNG_RED),
    });
  const failed = judgePageCaptures({ routeEntry: homeRoute, captures: [cap()], statesRun: ["page"] });
  assert.equal(failed.pass, false);
  const { v138Size, kitSize, v138Sha256, kitSha256, changed } = cap().pixels;
  const entry = { scope: "home", ruling: "A61.1", removalTrigger: "permanent", width: 1440 };
  const allow = [
    { ...entry, id: "home-ink", part: "root", property: "color", v138: "rgb(244, 238, 238)", kit: "rgb(200, 26, 26)" },
    { ...entry, id: "home-pixels", pixels: { [profileName(cap().profile)]: { v138Size, kitSize, v138Sha256, kitSha256, changed } } },
  ];
  const verdict = judgePageCaptures({ routeEntry: homeRoute, captures: [cap()], allow, statesRun: ["page"] });
  assert.equal(verdict.pass, true, JSON.stringify(verdict.problems));
  const summary = summarizeRcQuality({
    groups: [{ id: "docs", routes: [homeRoute] }],
    plannedRoutes: [homeRoute],
    routeResults: [{ id: "home", coreFaults: [], notExercised: [{ check: "graph" }, { check: "graph" }], pageCompare: verdict }],
    elapsedMs: 1000,
    maxMinutes: 30,
  });
  assert.equal(summary.pass, true);
  assert.ok(summary.allowedDifferences > 0);
  assert.deepEqual(summary.notExercised, { graph: 1 }, "counted once per route");
});

test("a run that cannot start, or runs out of time, still writes a failing report", async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-start-"));
  try {
    mkdirSync(path.join(root, "ref"));
    const v138Path = path.join(root, "ref", REFERENCE_FILENAME);
    writeFileSync(v138Path, "not the reference");
    const options = (out) => ({ ...parseRcQualityArgs(["--routes", "home"]), distDir: root, v138Path, outDir: path.join(root, out) });
    const { exitCode, payload } = await runRcSiteQuality(options("out"));
    assert.equal(exitCode, 1);
    assert.match(payload.summary.startupError, /SHA-256 mismatch/);
    assert.deepEqual(payload.summary.missingRoutes, ["home"]);
    assert.equal(readdirSync(path.join(root, "out")).length, 4);
    await assert.rejects(runRcSiteQuality(options("out")), /must be empty/);

    const late = await runRcSiteQuality({ ...options("late"), maxMinutes: -1 });
    assert.equal(late.payload.summary.timedOut, true);
    assert.equal(late.exitCode, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const repeatRoute = (await buildPageMap()).routes.find((r) => r.id === "home");
const repeatProfile = { width: 1440, dpr: 1, scale: 1, touch: false };
const sha = (png) => createHash("sha256").update(png).digest("hex");
const PNG_RED_EDGE = makeSolidPng(200, 26, 26, { singlePixelDelta: 7 });
const PNG_BLACK_EDGE = makeSolidPng(0, 0, 0, { singlePixelDelta: 7 });
/** One attempt: v1.38's picture, ours, and what else was measured. */
const attempt = (v138, site, { color = "rgb(1, 1, 1)", height = 900 } = {}) => {
  const rects = (h) => ({ root: { x: 0, y: 0, width: 1440, height: h } });
  return {
    pictures: { "site.png": site },
    capture: buildMappedPageCapture({
      profile: repeatProfile,
      v138Values: { root: { color: "rgb(1, 1, 1)" } },
      siteValues: { root: { color } },
      v138Rects: rects(900),
      siteRects: rects(height),
      diff: diffImages(v138, site, { PNG }),
      v138Sha256: sha(v138),
      kitSha256: sha(site),
    }),
  };
};
const pinOf = ({ capture: { pixels } }) => [{
  state: "page",
  id: "home-pixels",
  scope: "Test",
  ruling: "A494",
  removalTrigger: "permanent",
  pixels: { [profileName(repeatProfile)]: Object.fromEntries(["v138Size", "kitSize", "v138Sha256", "kitSha256", "changed"].map((key) => [key, pixels[key]])) },
}];
const repeatWith = async (attempts, allow = pinOf(attempt(PNG_BLACK, PNG_RED)), options = {}) => {
  let taken = 1;
  const { capture, pictures } = await repeatPicture({ route: repeatRoute, first: attempts[0], allow, again: async () => attempts[taken++], ...options });
  const verdict = judgePageCaptures({ routeEntry: repeatRoute, captures: [capture], allow });
  return { taken, capture, pictures, pass: verdict.pass, verdict };
};

test("a view that misses only its pinned picture passes on an exact repeat and is reported (A537)", async () => {
  const right = attempt(PNG_BLACK, PNG_RED);
  const once = await repeatWith([right]);
  assert.deepEqual([once.taken, once.pass, once.capture.attempts], [1, true, undefined], "an exact view is taken once");

  const healed = await repeatWith([attempt(PNG_BLACK, PNG_RED_EDGE), right]);
  assert.deepEqual([healed.taken, healed.pass], [2, true]);
  assert.equal(healed.pictures["site.png"], PNG_RED, "the pictures of the attempt that counts");
  assert.deepEqual(healed.capture.attempts.map(({ v138Exact, siteExact }) => [v138Exact, siteExact]), [[true, false], [true, true]]);
  const { repeatedViews, pass } = summarizeRcQuality({
    groups: [{ id: "docs", routes: [repeatRoute] }],
    plannedRoutes: [repeatRoute],
    routeResults: [{ id: "home", coreFaults: [], pageCompare: healed.verdict }],
    elapsedMs: 1000,
    maxMinutes: 30,
  });
  assert.equal(pass, true);
  assert.deepEqual(repeatedViews, [{ page: "home", view: "w1440", attempts: healed.capture.attempts }]);
});

test("a repeat never accepts another picture, nor the two right ones from different attempts (A537)", async () => {
  const wrong = attempt(PNG_BLACK, PNG_RED_EDGE);
  const three = await repeatWith([wrong, wrong, wrong, attempt(PNG_BLACK, PNG_RED)]);
  assert.deepEqual([three.taken, three.pass, three.capture.attempts.length], [3, false, 3], "a wrong picture three times");

  const split = await repeatWith([attempt(PNG_BLACK, PNG_RED_EDGE), attempt(PNG_BLACK_EDGE, PNG_RED), attempt(PNG_BLACK, PNG_RED_EDGE)]);
  assert.equal(split.pass, false, "v1.38's right picture and ours in two attempts");
  assert.deepEqual(split.capture.attempts.map(({ v138Exact, siteExact }) => [v138Exact, siteExact]), [[true, false], [false, true], [true, false]]);
});

test("only a missed picture is repeated: no other size, box, value, frame place, missing pin or capture error (A537)", async () => {
  const right = attempt(PNG_BLACK, PNG_RED);
  const pin = pinOf(right);
  const big = makeSolidPng(200, 26, 26, { height: 21 });
  const frame = attempt(PNG_BLACK, PNG_RED_EDGE);
  frame.capture.frame = [{ id: "breadcrumb", removed: false, why: "moved" }];
  const error = { capture: { state: "page", profile: repeatProfile, error: "Site capture truncated below fold" } };
  for (const [name, first, allow] of [
    ["value", attempt(PNG_BLACK, PNG_RED_EDGE, { color: "rgb(2, 2, 2)" }), pin],
    ["picture size", attempt(PNG_BLACK, big), pin],
    ["frame place", frame, pin],
    ["capture error", error, pin],
    ["no pin", attempt(PNG_BLACK, PNG_RED_EDGE), []],
  ]) {
    const { taken, pass } = await repeatWith([first, right], allow);
    assert.deepEqual([taken, pass], [1, false], name);
  }
  const listed = { scope: "Test", ruling: "A494", removalTrigger: "permanent", id: "gone", width: 1440, touch: false, dpr: 1, scale: 1, part: "root", property: "color", v138: "rgb(1, 1, 1)", kit: "rgb(2, 2, 2)" };
  assert.equal((await repeatWith([attempt(PNG_BLACK, PNG_RED_EDGE), right], [...pin, listed])).taken, 1, "a listed difference that is gone");
  const broken = await repeatPicture({ route: repeatRoute, first: attempt(PNG_BLACK, PNG_RED_EDGE), allow: pin, again: async () => { throw new Error("The browser did not start"); } });
  assert.match(broken.capture.error, /did not start/);
  assert.equal(broken.capture.attempts.length, 1, "the view stays in the report");
  assert.equal(broken.pictures["site.png"], PNG_RED_EDGE);
  await assert.rejects(repeatPicture({ route: repeatRoute, first: attempt(PNG_BLACK, PNG_RED_EDGE), allow: pin, again: async () => { throw new Error("goto timed out"); } }), /timed out/);

  for (const [name, second] of [["value", attempt(PNG_BLACK, PNG_RED, { color: "rgb(2, 2, 2)" })], ["box", attempt(PNG_BLACK, PNG_RED, { height: 901 })], ["error", error]]) {
    const { taken, pass } = await repeatWith([attempt(PNG_BLACK, PNG_RED_EDGE), second, right]);
    assert.deepEqual([taken, pass], [2, false], `${name} in the repeat`);
  }
});

test("more than 10 repeated views fail the run, counted over all its jobs (A537)", async () => {
  assert.equal(MAX_REPEATED_VIEWS, 10);
  const wrong = attempt(PNG_BLACK, PNG_RED_EDGE);
  assert.equal((await repeatWith([wrong, attempt(PNG_BLACK, PNG_RED)], undefined, { repeatedBefore: 11 })).taken, 1, "past the limit nothing is repeated");
  const view = { page: "home", view: "w412-touch", attempts: [{ changed: 401, maxChannelDelta: 255, v138Exact: true, siteExact: false }, { changed: 400, maxChannelDelta: 255, v138Exact: true, siteExact: true }] };
  const jobs = (...counts) => counts.map((n) => ({ repeatedViews: Array(n).fill(view) }));
  assert.equal(describeRepeats(jobs(4, 0, 6)).pass, true);
  assert.equal(describeRepeats(jobs(4, 1, 6)).pass, false);
  assert.deepEqual(describeRepeats(jobs(1)).lines, ["home w412-touch: attempt 1 401 px, delta 255, v1.38 exact, site differs; attempt 2 400 px, delta 255, v1.38 exact, site exact"]);
  assert.throws(() => describeRepeats([{}]), /does not say/);

  const summary = (n) => summarizeRcQuality({
    groups: [{ id: "docs", routes: [repeatRoute] }],
    plannedRoutes: [repeatRoute],
    routeResults: [{ id: "home", coreFaults: [], pageCompare: { pass: true, status: "pass", problems: [], stale: [], captures: Array.from({ length: n }, () => ({ profile: repeatProfile, attempts: view.attempts })) } }],
    elapsedMs: 1000,
    maxMinutes: 30,
  }).pass;
  assert.deepEqual([summary(10), summary(11)], [true, false]);

  const { jobs: workflow } = parseYaml(readFileSync(".github/workflows/rc-site-quality.yml", "utf8"));
  const closing = workflow["repeated-views"];
  assert.equal(closing.needs, "rc-site-quality");
  assert.equal(closing.if, "${{ !cancelled() }}", "also after a failed job");
  assert.match(closing.steps.at(-1).run, /rc-site-quality-repeats\.mjs reports "\$NEEDED_REPORTS"$/);
  assert.equal(closing.steps.at(-1).env.NEEDED_REPORTS, "${{ inputs.groups == '' && 6 || 1 }}");
  assert.equal(workflow["rc-site-quality"].strategy.matrix.shard.length, 6, "the number of reports the closing job needs");
  const { with: download } = closing.steps.find(({ uses }) => uses?.startsWith("actions/download-artifact@"));
  assert.equal(download.pattern, "rc-site-quality-report-${{ github.run_id }}-*", "of every attempt");
});

test("the closing job reads the newest report of every job and fails on a missing one (A537)", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-repeats-"));
  const view = { page: "home", view: "w1440", attempts: [{ changed: 1, maxChannelDelta: 1, v138Exact: true, siteExact: false }] };
  const report = (name, n) => {
    mkdirSync(path.join(dir, name), { recursive: true });
    writeFileSync(path.join(dir, name, "rc-site-quality-summary.json"), JSON.stringify({ repeatedViews: Array(n).fill(view) }));
  };
  try {
    assert.equal(closeRun(path.join(dir, "none"), 1).pass, false, "no report at all");
    for (const shard of [1, 2, 3, 4, 5]) report(`rc-site-quality-report-77-1-${shard}`, 2);
    const missing = closeRun(dir, 6);
    assert.equal(missing.pass, false);
    assert.match(missing.text, /10 \(at most 10\), from 5 reports, but 6 are needed/);
    report("rc-site-quality-report-77-1-6", 5);
    assert.equal(closeRun(dir, 6).pass, false, "15 views");
    report("rc-site-quality-report-77-2-6", 0);
    assert.equal(closeRun(dir, 6).pass, true, "the re-run of one job replaces its first report only");
    report("rc-site-quality-report-77-10-6", 1);
    assert.equal(closeRun(dir, 6).pass, false, "attempt 10 is newer than attempt 2");
    report(".", 3);
    assert.deepEqual([closeRun(dir, 1).pass, closeRun(dir, 6).pass], [true, false], "a single report lies straight in the folder");
    assert.throws(() => closeRun(dir, Number.NaN), /how many reports/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an entry matches a heading that only v1.38 has by its hash, and no other heading", () => {
  const absent = (part) => ({ part, property: "present", v138: "yes", kit: "no" });
  const judged = (part, entry) => {
    const { capture } = attempt(PNG_BLACK, PNG_BLACK);
    capture.differences = [absent(part)];
    return judgePageCaptures({ routeEntry: repeatRoute, captures: [capture], allow: [{ ...absent(entry), id: "heading", scope: "Test", ruling: "A454", removalTrigger: "permanent" }] }).pass;
  };
  assert.equal(judged("section:private", v138OnlyPart("section:private")), true);
  assert.equal(judged("section:other", v138OnlyPart("section:private")), false);
  assert.equal(judged("section:private", "v138-only:1"), false, "a report's placeholder is no entry");
  assert.doesNotMatch(v138OnlyPart("section:private"), /private/);
});
