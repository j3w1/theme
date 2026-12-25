import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { buildDetailedRoutes } from "../site/lib/routes.mjs";
import { MOTION_POPUPS, MOTION_ROOTS, reportJson, runRcSiteQuality } from "../scripts/ci/rc-site-quality.mjs";
import {
  ALLOWED_WIDTHS,
  assertSafeDirs,
  checksForRoute,
  CORE_SUITE_CHECKS,
  idleFaults,
  WHOLE_PAGE_CHECKS,
  DROPPED_MOCKUP_ONLY,
  loadApprovedTokenHexes,
  MAX_ALLOWED_MINUTES,
  parseRcQualityArgs,
  partitionRouteGroups,
  REPO_ROOT,
  ROLE_INKS,
  selectPlannedGroups,
  shardGroups,
  stageRcQualityArtifacts,
  summarizeRcQuality,
} from "../scripts/ci/rc-site-quality-lib.mjs";

test("rc-site-quality.yml runs only on demand, uses bash and root dist, has no v1.38 reference access, and never gates release-gate", () => {
  const rawYaml = readFileSync(".github/workflows/rc-site-quality.yml", "utf8");
  assert.doesNotMatch(rawYaml, /V138_REFERENCE|hosted-parity|docs-site-v1\.38/, "must not access the private v1.38 reference");
  const rcYaml = parseYaml(rawYaml);
  assert.deepEqual(Object.keys(rcYaml.on), ["workflow_dispatch"]);
  assert.equal(Number(rcYaml.on.workflow_dispatch.inputs.max_minutes.default), 30, "default runner budget leaves setup/upload headroom under 45m");
  assert.deepEqual(rcYaml.permissions, { contents: "read" });
  const job = rcYaml.jobs["rc-site-quality"];
  assert.ok(job, "rc-site-quality job present");
  assert.equal(job["timeout-minutes"], 45, "capped runtime <= 45m");
  assert.match(job.container.image, /^mcr\.microsoft\.com\/playwright:v1\.66\.1-noble@sha256:[0-9a-f]{64}$/);

  const checkoutStep = job.steps.find((s) => s.uses?.startsWith("actions/checkout@") && s.with?.ref);
  assert.equal(checkoutStep.with.ref, "${{ github.sha }}");

  const qualityStep = job.steps.find((s) => s.id === "quality");
  assert.ok(qualityStep, "quality step present");
  assert.equal(qualityStep.shell, "bash", "quality step must explicitly run under bash for array syntax");
  assert.match(qualityStep.run, /--dist dist\b/, "quality step must pass repository-root dist output of pnpm run site:build");
  assert.doesNotMatch(qualityStep.run, /site\/\.vitepress\/dist/, "must not pass wrong site/.vitepress/dist path");
  assert.doesNotMatch(qualityStep.run, /has_artifacts=true/, "has_artifacts must only be emitted by the runner after staging succeeds");

  const uploadStep = job.steps.find((s) => s.uses?.startsWith("actions/upload-artifact@"));
  assert.ok(uploadStep, "uploads verified reports");
  assert.match(uploadStep.if, /steps\.quality\.outputs\.has_artifacts == 'true'/);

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
  const allRouteIds = ["axe", "reflow", "page-motion", "mobile-layout", "page-integrity"];
  const ids = [...allRouteIds, "phone-note"];
  assert.deepEqual(WHOLE_PAGE_CHECKS.map((c) => c.id), ids);
  for (const route of [{ id: "home", kind: "doc" }, { id: "j3button", kind: "component" }, { id: "app-windows", kind: "app-theme" }]) {
    const own = checksForRoute(route).map((c) => c.id);
    const expected = route.kind === "component" ? ids : allRouteIds;
    assert.deepEqual(own.filter((id) => ids.includes(id)), expected, route.id);
    assert.equal(own.includes("phone-note"), route.kind === "component", route.id);
    assert.equal(new Set(own).size, own.length);
  }
});

test("partitionRouteGroups and selectPlannedGroups cover every canonical route and fail closed on unknown filters", async () => {
  const { orderedRoutes } = await buildDetailedRoutes();
  const groups = partitionRouteGroups(orderedRoutes, { groupSize: 30 });
  assert.ok(groups.length >= 3, "expected docs, app-themes, and component groups");
  const seen = new Set();
  for (const g of groups) {
    assert.ok(g.routes.length > 0, `empty group ${g.id}`);
    for (const r of g.routes) {
      assert.equal(seen.has(r.fullPath), false, `duplicate route ${r.fullPath}`);
      seen.add(r.fullPath);
    }
  }
  assert.equal(seen.size, orderedRoutes.length, "all canonical routes must be covered");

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
  const { orderedRoutes: routes } = await buildDetailedRoutes();
  const groups = partitionRouteGroups(routes, { groupSize: 30 });
  const parts = strategy.matrix.shard.map((index) => shardGroups(groups, { index, total }).flatMap((g) => g.routes.map((r) => r.id)));
  assert.deepEqual(parts.flat().sort(), routes.map((r) => r.id).sort());
  assert.ok(Math.max(...parts.map((p) => p.length)) - Math.min(...parts.map((p) => p.length)) <= 1);
});

test("parseRcQualityArgs enforces strict CLI contract, rejects duplicates and unsupported widths, and caps max-minutes at 35", () => {
  assert.equal(MAX_ALLOWED_MINUTES, 35);
  assert.ok(ALLOWED_WIDTHS.includes(1600), "supports width 1600");
  assert.ok(!ALLOWED_WIDTHS.includes(360), "rejects unsupported width 360");
  assert.deepEqual(parseRcQualityArgs(["--widths", "1600,1440"]).widths, [1600, 1440]);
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

test("summarizeRcQuality handles clean pass, coreFaults fail, notExercised counting, and empty plan refusal", async () => {
  const { orderedRoutes } = await buildDetailedRoutes();
  const homeRoute = orderedRoutes.find((r) => r.id === "home");

  const passSummary = summarizeRcQuality({
    groups: [{ id: "docs", routes: [homeRoute] }],
    plannedRoutes: [homeRoute],
    routeResults: [{ id: "home", coreFaults: [], notExercised: [{ check: "graph" }, { check: "graph" }] }],
    elapsedMs: 1000,
    maxMinutes: 30,
  });
  assert.equal(passSummary.pass, true);
  assert.equal(passSummary.pagesPassed, 1);
  assert.deepEqual(passSummary.notExercised, { graph: 1 }, "counted once per route");

  const failSummary = summarizeRcQuality({
    groups: [{ id: "docs", routes: [homeRoute] }],
    plannedRoutes: [homeRoute],
    routeResults: [{ id: "home", coreFaults: [{ check: "overflow", detail: "overflows" }] }],
    elapsedMs: 1000,
    maxMinutes: 30,
  });
  assert.equal(failSummary.pass, false);
  assert.equal(failSummary.coreFaults, 1);

  assert.throws(
    () => summarizeRcQuality({ groups: [], plannedRoutes: [], routeResults: [], elapsedMs: 100, maxMinutes: 30 }),
    /non-empty plannedRoutes/,
  );
});

test("a check that finds nothing on a page it must cover is a fault", () => {
  const route = { id: "j3pricechart", kind: "component" };
  const all = new Set(checksForRoute(route).map(({ id }) => id));
  assert.deepEqual(idleFaults(route, all), []);
  assert.deepEqual(idleFaults(route, new Set([...all].filter((id) => !["stamp", "colour-share", "scroll-all"].includes(id)))).map(({ check }) => check), ["colour-share", "stamp"]);
});

test("stageRcQualityArtifacts stages only verified JSON reports, rejects unicode-escaped HTML, unexpected files, and symlinks", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-stage-"));
  const outDir = path.join(root, "out");
  const uploadDir = path.join(root, "upload");
  try {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, "rc-site-quality-summary.json"), JSON.stringify({ pass: true }) + "\n");
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ routes: [] }) + "\n");
    writeFileSync(path.join(outDir, "dropped-mockup-checks.json"), JSON.stringify({ dropped: [] }) + "\n");

    const staged = stageRcQualityArtifacts({ outDir, uploadDir, repoDir: REPO_ROOT });
    assert.equal(staged.files.length, 3);

    // Unexpected file must fail closed.
    const extra = path.join(outDir, "unexpected.json");
    writeFileSync(extra, "{}");
    assert.throws(
      () => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u-extra"), repoDir: REPO_ROOT }),
      /Unexpected file.*unexpected\.json/,
    );
    rmSync(extra);

    // Unicode-escaped HTML inside JSON must be rejected after JSON.parse.
    writeFileSync(path.join(outDir, "core-suite-report.json"), '{"leaked":"\\u003c!doctype html\\u003e\\u003chtml\\u003e"}');
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u3"), repoDir: REPO_ROOT }), /raw HTML markup/);
    writeFileSync(path.join(outDir, "core-suite-report.json"), JSON.stringify({ routes: [] }));

    // Symlink inside outDir must fail closed.
    symlinkSync("/etc/hosts", path.join(outDir, "evil.json"));
    assert.throws(() => stageRcQualityArtifacts({ outDir, uploadDir: path.join(root, "u5"), repoDir: REPO_ROOT }), /symbolic link/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rc-site-quality CLI --list-groups --json and --dry-run --json both succeed with exact page count", async () => {
  const expectedCount = (await buildDetailedRoutes()).orderedRoutes.length;
  for (const mode of ["list-groups", "dry-run"]) {
    const out = execFileSync(process.execPath, ["scripts/ci/rc-site-quality.mjs", `--${mode}`, "--json"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    const parsed = JSON.parse(out);
    assert.equal(parsed.mode, mode);
    assert.equal(parsed.pageCount, expectedCount);
    assert.equal(parsed.coreChecks.length, 15);
    assert.equal(parsed.wholePageChecks.length, 6);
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

test("a run that cannot start, or runs out of time, still writes a failing report", async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "j3w1-rcq-start-"));
  try {
    const missingDist = path.join(root, "does-not-exist");
    const options = (out) => ({ ...parseRcQualityArgs(["--routes", "home"]), distDir: missingDist, outDir: path.join(root, out) });
    const { exitCode, payload } = await runRcSiteQuality(options("out"));
    assert.equal(exitCode, 1);
    assert.match(payload.summary.startupError, /does not exist/);
    assert.deepEqual(payload.summary.missingRoutes, ["home"]);
    assert.equal(readdirSync(path.join(root, "out")).length, 3);
    await assert.rejects(runRcSiteQuality(options("out")), /must be empty/);

    const late = await runRcSiteQuality({ ...options("late"), distDir: root, maxMinutes: -1 });
    assert.equal(late.payload.summary.timedOut, true);
    assert.match(late.payload.summary.startupError, /Deadline exceeded before http\.listen/);
    assert.equal(late.exitCode, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
