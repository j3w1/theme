import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { readJson, repoRoot } from "../scripts/lib/fs.mjs";
import { buildDetailedRoutes } from "../site/lib/routes.mjs";
import {
  buildPageMap,
  findPageMapEntry,
  NO_V138_REFERENCE,
  resolveRouteForV138Hash,
  V138_COMPONENT_PAGE_IDS,
  V138_DOC_PAGE_IDS,
  V138_PAGE_IDS,
  verifyPageMap,
} from "../site/lib/page-map.mjs";
import {
  aggregateLeakProfiles,
  checkOpenAllowances,
  countChangesOutsideRect,
  evaluateLeakCheck,
  formatPageCheckJson,
  formatPageCheckMarkdown,
  intersectRects,
  isLeakGateEligible,
  jsonErrorLine,
  judgePageCaptures,
  loadPreviousPageSummary,
  parsePageCheckArgs,
  resolveScrollLayerFlag,
  runCleanupAll,
  stitchVerticalPngs,
  takeOffFrame,
  validateFrameList,
  validatePageAllowList,
  withDeadline,
} from "../site/lib/page-check.mjs";
import { REFERENCE_SHA256, Refusal } from "../scripts/tooling/parity-lib.mjs";

const execFileAsync = promisify(execFile);
const PAGE_CHECK_BIN = path.join(repoRoot, "scripts/tooling/page-check.mjs");

function sampleComputedValues(overrides = {}) {
  return {
    root: {
      width: 92,
      height: 24,
      "padding-top": "0px",
      "padding-right": "8px",
      "padding-bottom": "0px",
      "padding-left": "8px",
      "border-top-width": "1px",
      "border-top-style": "solid",
      "border-top-color": "rgb(229, 57, 53)",
      "outline-style": "none",
      "outline-width": "0px",
      "outline-color": "rgb(255, 255, 255)",
      "outline-offset": "0px",
      "font-family": '"Hack Nerd Font", monospace',
      "font-face": "Hack Nerd Font",
      "font-size": "11.5px",
      "font-weight": "700",
      "font-style": "normal",
      "line-height": "22px",
      color: "rgb(255, 240, 241)",
      "background-color": "rgb(125, 19, 16)",
      "background-image": "none",
      "box-shadow": "none",
      opacity: "1",
      ...overrides,
    },
  };
}

test("page map covers every orderedRoute with verified v1.38 hashes and zero unmapped routes", async () => {
  const { orderedRoutes } = await buildDetailedRoutes();
  const pageMap = await buildPageMap();
  const check = verifyPageMap(pageMap, { orderedRoutes });

  assert.equal(check.ok, true, `Expected clean page map, got: ${JSON.stringify(check.errors)}`);
  assert.equal(pageMap.referenceSha256, REFERENCE_SHA256);
  assert.equal(pageMap.counts.total, orderedRoutes.length);
  assert.equal(pageMap.counts.mapped, orderedRoutes.length);
  assert.equal(pageMap.counts.noV138Reference, 0);
  assert.deepEqual(pageMap.noV138Reference, []);
  assert.deepEqual(NO_V138_REFERENCE, {});

  // Confirmed in docs-site-v1.38.html (pages.js + topics.js + App.vue):
  // 59 doc/index/gallery/app-theme pages + 153 components = 212 canonical v1.38 pages.
  assert.equal(V138_DOC_PAGE_IDS.length, 59);
  assert.equal(V138_COMPONENT_PAGE_IDS.length, 153);
  assert.equal(V138_PAGE_IDS.size, 212);

  for (const confirmedId of [
    "home",
    "introduction",
    "playground",
    "build-docs",
    "changelog",
    "app-themes",
    "app-windows",
    "app-telegram",
    "app-orca",
    "app-obsidian",
    "app-ghostty",
    "app-warp",
    "app-claude-code",
    "app-codex",
    "app-chatgpt",
  ]) {
    const entry = findPageMapEntry(confirmedId, pageMap);
    assert.ok(entry, `Expected ${confirmedId} in page map`);
    assert.equal(entry.status, "mapped");
    assert.equal(entry.v138Hash, confirmedId);
    assert.equal(entry.v138Url, `docs-site-v1.38.html#${confirmedId}`);
    assert.equal(entry.noV138Reason, null);
  }

  // Every route in orderedRoutes has a unique mapped entry.
  const seenHashes = new Set();
  for (const route of orderedRoutes) {
    const entry = pageMap.byPath[route.path];
    assert.ok(entry, `Missing page-map entry for ${route.path}`);
    assert.equal(entry.id, route.id);
    assert.equal(entry.status, "mapped");
    assert.ok(V138_PAGE_IDS.has(entry.v138Hash), `${entry.v138Hash} not in V138_PAGE_IDS`);
    assert.equal(seenHashes.has(entry.v138Hash), false, `Duplicate v138Hash ${entry.v138Hash}`);
    seenHashes.add(entry.v138Hash);
  }
});

test("page map handles explicit no-v1.38-reference routes (A47.2) and fails closed on undeclared unknown routes", async () => {
  const { orderedRoutes } = await buildDetailedRoutes();
  const extraRoute = {
    ...orderedRoutes[0],
    id: "future-guide",
    kind: "doc",
    path: "/future-guide/",
    fullPath: "/theme/future-guide/",
    url: "https://j3w1.github.io/theme/future-guide/",
    title: "Future guide",
  };

  // Undeclared route with no v1.38 page must fail closed.
  await assert.rejects(
    () => buildPageMap({ orderedRoutes: [...orderedRoutes, extraRoute] }),
    /no v1\.38 page/i,
  );

  // Explicitly listed in noV138Reference -> clean A47.2 entry.
  const mapWithNoRef = await buildPageMap({
    orderedRoutes: [...orderedRoutes, extraRoute],
    noV138Reference: {
      "future-guide": "New 5.0 guide with no v1.38 counterpart (A47.2)",
    },
  });
  const check = verifyPageMap(mapWithNoRef, { orderedRoutes: [...orderedRoutes, extraRoute] });
  assert.equal(check.ok, true, JSON.stringify(check.errors));
  assert.equal(mapWithNoRef.counts.noV138Reference, 1);
  assert.equal(mapWithNoRef.noV138Reference.length, 1);
  const entry = mapWithNoRef.byId["future-guide"];
  assert.equal(entry.status, "no-v138-reference");
  assert.equal(entry.v138Hash, null);
  assert.equal(entry.v138Url, null);
  assert.match(entry.noV138Reason, /A47\.2/);

  // Page compare skips no-v1.38-reference cleanly without faking a v1.38 pass.
  const verdict = judgePageCaptures({
    routeEntry: entry,
    captures: [],
    allow: [],
    statesRun: ["page"],
  });
  assert.equal(verdict.pass, true);
  assert.equal(verdict.skipped, true);
  assert.equal(verdict.status, "no-v138-reference");
});

test("page map reuses D2-02 legacy-hash tables for section aliases and reverse hash lookup", async () => {
  const pageMap = await buildPageMap();
  const componentsExport = await readJson("exports/ui/components.json");
  const routeIndex = {
    base: "/theme/",
    components: componentsExport.components.map((c) => c.id),
  };

  // Direct v1.38 page hash
  assert.deepEqual(resolveRouteForV138Hash("#j3button", pageMap, { routeIndex }), {
    route: pageMap.byId.j3button,
    path: "/components/j3button/",
    hash: "",
    source: "v138-page",
  });

  // v1.38 page + renamed section alias via legacy-hash.mjs COMPONENT_SECTION_ALIASES
  assert.deepEqual(resolveRouteForV138Hash("#j3button-do-and-dont", pageMap, { routeIndex }), {
    route: pageMap.byId.j3button,
    path: "/components/j3button/",
    hash: "#usage",
    source: "v138-section",
  });

  // v1.38 doc page + renamed section alias via PAGE_SECTION_ALIASES
  assert.deepEqual(resolveRouteForV138Hash("#install-without-vue", pageMap, { routeIndex }), {
    route: pageMap.byId.install,
    path: "/install/",
    hash: "#install-the-package",
    source: "v138-section",
  });

  // 4.x legacy hub anchor delegated to resolveLegacyHash
  assert.deepEqual(resolveRouteForV138Hash("#c-button--public-api", pageMap, { routeIndex }), {
    route: pageMap.byId.j3button,
    path: "/components/j3button/",
    hash: "#api",
    source: "legacy-hash",
  });

  // 4.x historical TOC anchor delegated to resolveLegacyHash
  assert.deepEqual(resolveRouteForV138Hash("#for-agents", pageMap, { routeIndex }), {
    route: pageMap.byId["use-with-agents"],
    path: "/use-with-agents/",
    hash: "#prompt",
    source: "legacy-hash",
  });

  // Reverse legacyHashes populated from legacy-hash.mjs tables
  assert.ok(pageMap.byId["use-with-agents"].legacyHashes.includes("#for-agents"));
  assert.ok(pageMap.byId.introduction.legacyHashes.includes("#d-identity"));
  assert.ok(pageMap.byId["gallery-shell"].legacyHashes.includes("#gallery-shell"));
  assert.equal(pageMap.byId.j3button.sectionAliases["do-and-dont"], "usage");
});

test("A61.1 structured allow validation enforces id, scope, ruling, removalTrigger and Job F open-issue check", () => {
  const valid = validatePageAllowList([
    {
      id: "allow-intro-lead-height",
      scope: "introduction page main line-height",
      ruling: "A61 test ruling",
      removalTrigger: "#375",
      state: "page",
      part: "main",
      property: "line-height",
      v138: "20px",
      kit: "18px",
    },
    {
      id: "allow-perm-rect",
      scope: "fractional dpr height rounding",
      ruling: "A59(a) permanent rounding",
      removalTrigger: "permanent",
      state: "page",
      dpr: 1.25,
      part: "main",
      property: "height",
      rectDelta: 0.5,
    },
  ]);

  assert.equal(valid.entries.length, 2);
  assert.equal(valid.p5Allow.length, 2);
  assert.equal(valid.p5Allow[0].ruling, "A61 test ruling");

  // Job F check: open trigger #375 blocks release; permanent passes.
  const open = checkOpenAllowances(valid.entries, new Set([375]));
  assert.equal(open.length, 1);
  assert.equal(open[0].id, "allow-intro-lead-height");
  assert.equal(checkOpenAllowances(valid.entries, new Set([999])).length, 0);

  // Missing A61.1 required fields must be refused.
  assert.throws(
    () =>
      validatePageAllowList([
        {
          scope: "missing id",
          ruling: "A61",
          removalTrigger: "permanent",
          part: "main",
          property: "color",
          v138: "rgb(1, 1, 1)",
          kit: "rgb(2, 2, 2)",
        },
      ]),
    Refusal,
  );
  assert.throws(
    () =>
      validatePageAllowList([
        {
          id: "bad-trigger",
          scope: "bad trigger",
          ruling: "A61",
          removalTrigger: "soon",
          part: "main",
          property: "color",
          v138: "rgb(1, 1, 1)",
          kit: "rgb(2, 2, 2)",
        },
      ]),
    Refusal,
  );
  // Duplicate id must be refused.
  assert.throws(
    () =>
      validatePageAllowList([
        {
          id: "dup",
          scope: "one",
          ruling: "A61",
          removalTrigger: "permanent",
          part: "main",
          property: "color",
          v138: "rgb(1, 1, 1)",
          kit: "rgb(2, 2, 2)",
        },
        {
          id: "dup",
          scope: "two",
          ruling: "A61",
          removalTrigger: "permanent",
          part: "h1",
          property: "color",
          v138: "rgb(1, 1, 1)",
          kit: "rgb(2, 2, 2)",
        },
      ]),
    Refusal,
  );
});

test("a page entry may name exactly two pictures that take turns, each with its own count (A494, A54.2)", async () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((digit) => digit.repeat(64));
  const size = { v138Size: "412x900", kitSize: "412x900" };
  const entry = (pin, removalTrigger = "permanent") => ({
    id: "picture",
    scope: "introduction",
    ruling: "A494, A54.2",
    removalTrigger,
    pixels: { "w412-touch-dpr1-s1": { ...size, v138Sha256: a, kitSha256: b, changed: 20, ...pin } },
  });
  const routeEntry = (await buildPageMap()).byId.introduction;
  const passes = (pin, seen) =>
    judgePageCaptures({
      routeEntry,
      allow: [entry(pin)],
      captures: [
        {
          state: "page",
          profile: { width: 412, touch: true, dpr: 1, scale: 1 },
          differences: [],
          rectDeltas: [],
          facts: { valuesEqual: true, rectsEqual: true },
          pixels: { ...size, v138Sha256: a, kitSha256: b, changed: 20, maxChannelDelta: 9, ...seen },
        },
      ],
    }).pass;

  const v138Forms = { v138Sha256: [a, c], changed: [20, 25] };
  assert.equal(passes(v138Forms, {}), true, "the first picture");
  assert.equal(passes(v138Forms, { v138Sha256: c, changed: 25 }), true, "the second picture");
  assert.equal(passes(v138Forms, { v138Sha256: c }), false, "a picture with the other one's count");
  assert.equal(passes(v138Forms, { v138Sha256: d, changed: 25 }), false, "a third picture");
  assert.equal(passes(v138Forms, { v138Sha256: c, changed: 25, kitSha256: d }), false, "another picture of ours");
  assert.equal(passes({ v138Sha256: [a, c] }, { v138Sha256: c }), true, "one count for both");

  const kitForms = { kitSha256: [b, c], changed: [20, 25] };
  assert.equal(passes(kitForms, { kitSha256: c, changed: 25 }), true, "our second picture");
  assert.equal(passes(kitForms, { kitSha256: d, changed: 25 }), false, "our third picture");

  const orZero = { orZero: true, maxChannelDelta: 9 };
  assert.equal(passes(orZero, {}), true, "the picture with a difference");
  assert.equal(passes(orZero, { kitSha256: a, changed: 0, maxChannelDelta: 0 }), true, "the picture without one");
  assert.equal(passes(orZero, { changed: 21 }), false, "neither of them");

  for (const [pin, message, trigger] of [
    [{ v138Sha256: [a, c, d] }, /exactly two different values/],
    [{ v138Sha256: [a, a] }, /exactly two different values/],
    [{ v138Sha256: [a, "c"] }, /64-hex/],
    [{ v138Sha256: [a, c], changed: [20, 20] }, /exactly two different values/],
    [{ v138Sha256: [a, c], changed: [20, 0] }, /positive integer/],
    [{ v138Sha256: [a, c], kitSha256: [b, d], changed: [20, 25] }, /more than two pictures/],
    [{ kitSha256: [b, c] }, /needs a changed list/],
    [{ changed: [20, 25] }, /needs a list of two checksums/],
    [{ ...orZero, v138Sha256: [a, c] }, /more than two pictures/],
    [{ orZero: true }, /needs maxChannelDelta/],
    [{ ...orZero, orZero: false }, /orZero must be true/],
    [v138Forms, /removalTrigger "permanent"/, "#1"],
  ]) {
    assert.throws(() => validatePageAllowList([entry(pin, trigger)]), message);
  }
});

test("judgePageCaptures enforces P5 rules (exact match, A48 raster-only, A55.1 scrollLayer, A59a rectDelta, stale allow)", async () => {
  const pageMap = await buildPageMap();
  const routeEntry = pageMap.byId.introduction;

  // 1. Exact pass at DPR 1
  const exact = judgePageCaptures({
    routeEntry,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
        differences: [],
        rectDeltas: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
        pixels: { changed: 0, maxChannelDelta: 0, v138Size: "1440x900", kitSize: "1440x900" },
      },
    ],
    allow: [],
  });
  assert.equal(exact.pass, true);
  assert.equal(exact.captures[0].status, "pass");

  // 2. Integer DPR pixel diff with empty allow MUST fail (no A48 on DPR 1)
  const intFail = judgePageCaptures({
    routeEntry,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
        differences: [],
        rectDeltas: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 2 },
        pixels: { changed: 12, maxChannelDelta: 2, v138Size: "1440x900", kitSize: "1440x900" },
      },
    ],
    allow: [],
  });
  assert.equal(intFail.pass, false);
  assert.equal(intFail.captures[0].status, "FAIL");
  assert.ok(intFail.diagnostics.length > 0);

  // 3. Fractional DPR 1.25 with equal values/rects and <= 1% / <= 2000 px passes as A48 raster-only
  const a48Pass = judgePageCaptures({
    routeEntry,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
        differences: [],
        rectDeltas: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 4 },
        pixels: { changed: 120, maxChannelDelta: 4, v138Size: "1800x1125", kitSize: "1800x1125" },
      },
    ],
    allow: [],
  });
  assert.equal(a48Pass.pass, true);
  assert.equal(a48Pass.captures[0].status, "raster-only");
  assert.equal(a48Pass.rasterOnly.count, 1);

  // 4. A55.1 scrollLayer lifts 2000 px cap while preserving 1% cap
  const a55Pass = judgePageCaptures({
    routeEntry,
    captures: [
      {
        state: "page",
        scrollLayer: true,
        profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 },
        differences: [],
        rectDeltas: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 6 },
        pixels: { changed: 2500, maxChannelDelta: 6, v138Size: "2160x1350", kitSize: "2160x1350" },
      },
    ],
    allow: [],
  });
  assert.equal(a55Pass.pass, true);
  assert.equal(a55Pass.captures[0].status, "raster-only");

  // 5. A59(a) declared exact rectDelta promotes fractional-DPR raster-only
  const a59Pass = judgePageCaptures({
    routeEntry,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
        differences: [{ part: "main", property: "height", v138: 800, kit: 800.5 }],
        rectDeltas: [{ part: "main", property: "height", v138: 800, kit: 800.5, delta: 0.5 }],
        facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["main"], maxChannelDelta: 3 },
        pixels: { changed: 40, maxChannelDelta: 3, v138Size: "1800x1125", kitSize: "1800x1125" },
      },
    ],
    allow: [
      {
        id: "a59-main-height",
        scope: "main height rounding at DPR 1.25",
        ruling: "A59(a) fractional rounding",
        removalTrigger: "permanent",
        state: "page",
        dpr: 1.25,
        part: "main",
        property: "height",
        rectDelta: 0.5,
      },
    ],
  });
  assert.equal(a59Pass.pass, true);
  assert.equal(a59Pass.captures[0].rectsAllowed, true);
  assert.equal(a59Pass.captures[0].status, "raster-only");
});

test("A61 docs-CSS leak check reuses P5 compareValues, detects leaks, and tags placeholder chromeMode", () => {
  const standalone = sampleComputedValues();
  const cleanInPage = sampleComputedValues();

  const cleanDocsChrome = evaluateLeakCheck({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "row-primary-rest",
    standaloneValues: standalone,
    sitePageValues: cleanInPage,
    chromeMode: "docs-chrome",
    inDocsLayout: true,
    inMain: true,
    inProse: true,
  });
  assert.equal(cleanDocsChrome.ok, true);
  assert.equal(cleanDocsChrome.gateEligible, true);
  assert.equal(cleanDocsChrome.differences.length, 0);
  assert.deepEqual(cleanDocsChrome.diagnostics, []);

  // a2.7: Missing context defaults strictly to ineligible (never assumes docs-chrome or ancestors).
  const missingContext = evaluateLeakCheck({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "row-primary-rest",
    standaloneValues: standalone,
    sitePageValues: cleanInPage,
  });
  assert.equal(missingContext.ok, true);
  assert.equal(missingContext.chromeMode, "unknown");
  assert.equal(missingContext.gateEligible, false);

  const missingAncestors = evaluateLeakCheck({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "row-primary-rest",
    standaloneValues: standalone,
    sitePageValues: cleanInPage,
    chromeMode: "docs-chrome",
  });
  assert.equal(missingAncestors.ok, true);
  assert.equal(missingAncestors.gateEligible, false);

  // Placeholder chromeMode must NEVER be gateEligible even when values match.
  const cleanPlaceholder = evaluateLeakCheck({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "row-primary-rest",
    standaloneValues: standalone,
    sitePageValues: cleanInPage,
    chromeMode: "placeholder",
  });
  assert.equal(cleanPlaceholder.ok, true);
  assert.equal(cleanPlaceholder.gateEligible, false);

  // Docs CSS leaking padding and line-height into the component MUST fail with file-scoped diagnostics.
  const leakedInPage = sampleComputedValues({
    "padding-top": "4px",
    "line-height": "26px",
    "font-face": "system font (Arial)",
  });
  const leaked = evaluateLeakCheck({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "row-primary-rest",
    standaloneValues: standalone,
    sitePageValues: leakedInPage,
    chromeMode: "docs-chrome",
    file: "dist/components/j3button/index.html",
  });
  assert.equal(leaked.ok, false);
  assert.equal(leaked.differences.length, 3);
  assert.deepEqual(
    leaked.differences.map((d) => [d.part, d.property, d.standalone, d.inPage]),
    [
      ["root", "padding-top", "0px", "4px"],
      ["root", "font-face", "Hack Nerd Font", "system font (Arial)"],
      ["root", "line-height", "22px", "26px"],
    ],
  );
  assert.equal(leaked.diagnostics.length, 3);
  assert.equal(leaked.diagnostics[0].file, "dist/components/j3button/index.html");
  assert.equal(leaked.diagnostics[0].rule, "a61-docs-css-leak");
});

test("CLI argument parser and JSON/Markdown formatters enforce A52 contract", async () => {
  assert.throws(() => parsePageCheckArgs(["--unknown"]), Refusal);
  assert.throws(() => parsePageCheckArgs(["--mode", "bogus"]), Refusal);
  assert.throws(() => parsePageCheckArgs(["--route", "/introduction/", "--route", "/home/"]), Refusal);
  assert.throws(() => parsePageCheckArgs(["--mode", "page"]), Refusal); // missing --route

  const parsed = parsePageCheckArgs([
    "--mode", "both",
    "--route", "/components/j3button/",
    "--v138", "/tmp/v138.html",
    "--out", "/tmp/out",
    "--widths", "1440",
    "--dpr", "1",
    "--scale", "1",
    "--json",
  ]);
  assert.equal(parsed.mode, "both");
  assert.equal(parsed.route, "/components/j3button/");
  assert.deepEqual(parsed.widths, [1440]);
  assert.equal(parsed.asJson, true);

  // CLI --list-map --json produces valid JSON covering all routes.
  const { stdout } = await execFileAsync(process.execPath, [PAGE_CHECK_BIN, "--list-map", "--json"], {
    cwd: repoRoot,
  });
  const mapOut = JSON.parse(stdout);
  assert.equal(mapOut.ok, true);
  assert.equal(mapOut.pageMap.counts.noV138Reference, 0);
  assert.ok(mapOut.pageMap.counts.total >= 78);

  // CLI refusal with --json ALWAYS emits valid JSON on stdout with exit code 2 (A52).
  let failed;
  try {
    await execFileAsync(process.execPath, [PAGE_CHECK_BIN, "--mode", "page", "--json"], {
      cwd: repoRoot,
    });
  } catch (err) {
    failed = err;
  }
  assert.ok(failed, "Expected CLI refusal to fail");
  assert.equal(failed.code, 2);
  const errJson = JSON.parse(failed.stdout);
  assert.equal(errJson.ok, false);
  assert.ok(Array.isArray(errJson.diagnostics) && errJson.diagnostics.length === 1);
  assert.equal(errJson.diagnostics[0].rule, "refusal");

  // Formatters produce valid JSON and non-empty Markdown.
  const report = {
    ok: true,
    mode: "page",
    route: "/introduction/",
    v138Hash: "introduction",
    chromeMode: "placeholder",
    diagnostics: [],
    pageCompare: {
      pass: true,
      skipped: false,
      status: "pass",
      problems: [],
      captures: [],
    },
    leakCheck: null,
  };
  assert.deepEqual(JSON.parse(formatPageCheckJson(report)), report);
  assert.match(formatPageCheckMarkdown(report), /Page check: \/introduction\//);
});

test("a component without a parity description gets its page compared and its leak check reported as not run", async (t) => {
  const md = formatPageCheckMarkdown({ ok: true, mode: "both", route: "/components/j3tooltip/", diagnostics: [], leakCheck: null, leakNotRun: "no file" });
  assert.match(md, /Result: \*\*PASS\*\* \(page compare only; leak check not run\)/);
  assert.match(md, /Status: \*\*NOT RUN\*\*/);

  // The CLI no longer refuses the page in mode both (it stops later, at the missing reference); mode leak still does.
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-norun-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const refusal = async (mode) => {
    const args = [PAGE_CHECK_BIN, "--mode", mode, "--route", "/components/j3tooltip/", "--out", path.join(dir, "out"), "--json"];
    const failed = await execFileAsync(process.execPath, args, { cwd: repoRoot }).then(() => null, (error) => error);
    return JSON.parse(failed.stdout).diagnostics[0].message;
  };
  assert.match(await refusal("both"), /Missing --v138/);
  assert.match(await refusal("leak"), /No parity description/);
});

test("A48.4 round-trip: loadPreviousPageSummary reads page-check summary.json and computes same-Chromium delta (a1.1)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-prev-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  const prevSummary = {
    ok: true,
    mode: "page",
    route: "/introduction/",
    routeId: "introduction",
    environment: { browser: "136.0.7103.25" },
    matrix: "widths 1440; DPR 1.25; touch no; scales 1; states page; narrow run, not the full Job C matrix",
    pageCompare: {
      pass: true,
      status: "raster-only",
      captures: [
        {
          state: "page",
          status: "raster-only",
          rasterOnly: true,
          pass: true,
          profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
          differences: [],
          rectDeltas: [],
          allowed: [],
          unexpected: [],
          facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 4 },
          pixels: { changed: 100, maxChannelDelta: 4, v138Size: "1800x1125", kitSize: "1800x1125" },
        },
      ],
    },
  };
  const summaryPath = path.join(dir, "summary.json");
  await fs.writeFile(summaryPath, JSON.stringify(prevSummary, null, 2));

  const loaded = loadPreviousPageSummary(dir);
  assert.equal(loaded.component, "introduction");
  assert.equal(loaded.captures.length, 1);

  const pageMap = await buildPageMap();
  const verdict = judgePageCaptures({
    routeEntry: pageMap.byId.introduction,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
        differences: [],
        rectDeltas: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 4 },
        pixels: { changed: 130, maxChannelDelta: 4, v138Size: "1800x1125", kitSize: "1800x1125" },
      },
    ],
    browser: "136.0.7103.25",
    previous: loaded,
    file: "dist/introduction/index.html",
  });
  assert.equal(verdict.pass, true);
  assert.equal(verdict.rasterOnly.compared, true);
  assert.equal(verdict.rasterOnly.deltaChanged, 30);
});

test("A55.1 --scroll-layer flag, below-fold stitchVerticalPngs, and affirmative chrome eligibility (a1.2, a1.3, a1.5)", async () => {
  const { PNG } = await import("pngjs");
  const parsed = parsePageCheckArgs([
    "--mode", "page",
    "--route", "/introduction/",
    "--scroll-layer",
    "--timeout", "30000",
  ]);
  assert.equal(parsed.scrollLayer, true);
  assert.equal(parsed.timeout, 30000);

  // Build two 4x4 tiles where tile 2 (below the fold) has a distinct red pixel at (2, 2).
  const makeTile = (rgba) => {
    const img = new PNG({ width: 4, height: 4 });
    for (let i = 0; i < img.data.length; i += 4) img.data.set(rgba, i);
    return PNG.sync.write(img);
  };
  const topPng = makeTile([0, 0, 0, 255]);
  const bottomPngA = makeTile([0, 0, 0, 255]);
  const bottomImgB = PNG.sync.read(bottomPngA);
  bottomImgB.data.set([229, 57, 53, 255], (2 * 4 + 2) * 4);
  const bottomPngB = PNG.sync.write(bottomImgB);

  const stitchedA = PNG.sync.read(stitchVerticalPngs([{ png: topPng, offsetY: 0 }, { png: bottomPngA, offsetY: 4 }], 8));
  const stitchedB = PNG.sync.read(stitchVerticalPngs([{ png: topPng, offsetY: 0 }, { png: bottomPngB, offsetY: 4 }], 8));
  assert.equal(stitchedA.height, 8);
  assert.equal(stitchedB.height, 8);
  const pxOffset = (6 * 4 + 2) * 4;
  assert.deepEqual([...stitchedA.data.slice(pxOffset, pxOffset + 4)], [0, 0, 0, 255]);
  assert.deepEqual([...stitchedB.data.slice(pxOffset, pxOffset + 4)], [229, 57, 53, 255]);

  // Affirmative chrome eligibility: unknown chrome or missing J3Prose/J3DocsLayout is NEVER gateEligible.
  assert.equal(isLeakGateEligible({ chromeMode: "docs-chrome", inDocsLayout: true, inMain: true, inProse: true }), true);
  assert.equal(isLeakGateEligible({ chromeMode: "docs-chrome", inDocsLayout: true, inMain: true, inProse: false }), false);
  assert.equal(isLeakGateEligible({ chromeMode: "unknown", inDocsLayout: false, inMain: true, inProse: true }), false);
  assert.equal(isLeakGateEligible({ chromeMode: "placeholder", inDocsLayout: false, inMain: true, inProse: false }), false);

  // Aggregate across profiles: one ineligible profile makes the whole leak check ineligible.
  const agg = aggregateLeakProfiles({
    componentId: "j3button",
    route: "/components/j3button/",
    state: "alone-primary-rest",
    profiles: [
      { profile: "w1440-dpr1-s1", ok: true, chromeMode: "docs-chrome", gateEligible: true, differences: [], diagnostics: [] },
      { profile: "w412-dpr1-s1", ok: true, chromeMode: "unknown", gateEligible: false, differences: [], diagnostics: [] },
    ],
  });
  assert.equal(agg.ok, true);
  assert.equal(agg.gateEligible, false);
});

test("A52 static import boundary, file-scoped diagnostics, fixture-input refusal, and bounded cleanup (a1.4, a1.7, a1.8, a1.9)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a52-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  // a1.7: scripts/tooling/page-check.mjs statically imports ONLY node:* built-ins.
  const src = await fs.readFile(PAGE_CHECK_BIN, "utf8");
  const staticImports = [...src.matchAll(/^import\s+[\s\S]*?\s+from\s+["']([^"']+)["'];/gm)].map((m) => m[1]);
  assert.ok(staticImports.length > 0);
  for (const spec of staticImports) {
    assert.ok(spec.startsWith("node:"), `Static import ${spec} must be dynamic inside run() for A52 --json boundary`);
  }

  // a1.4 + a1.8: j3text requires kit.copy from --v138 -> refuses cleanly with parity spec path in JSON.
  let copyErr;
  try {
    await execFileAsync(
      process.execPath,
      [PAGE_CHECK_BIN, "--mode", "leak", "--route", "/components/j3text/", "--out", path.join(dir, "out1"), "--json"],
      { cwd: repoRoot },
    );
  } catch (err) {
    copyErr = err;
  }
  assert.ok(copyErr);
  assert.equal(copyErr.code, 2);
  const copyJson = JSON.parse(copyErr.stdout);
  assert.equal(copyJson.ok, false);
  assert.equal(copyJson.diagnostics[0].file, "packages/ui/tests/parity/j3text.mjs");

  // a1.8: malformed --allow JSON reports exact allow file path and line number.
  const badAllow = path.join(dir, "bad-allow.json");
  await fs.writeFile(badAllow, "{\n  \"broken\": \n");
  const fakeDist = path.join(dir, "dist");
  await fs.mkdir(fakeDist, { recursive: true });
  let allowErr;
  try {
    await execFileAsync(
      process.execPath,
      [
        PAGE_CHECK_BIN,
        "--mode", "leak",
        "--route", "/components/j3button/",
        "--dist", fakeDist,
        "--out", path.join(dir, "out2"),
        "--allow", badAllow,
        "--json",
      ],
      { cwd: repoRoot },
    );
  } catch (err) {
    allowErr = err;
  }
  assert.ok(allowErr);
  assert.equal(allowErr.code, 2);
  const allowJson = JSON.parse(allowErr.stdout);
  assert.equal(allowJson.diagnostics[0].file, badAllow);
  assert.equal(allowJson.diagnostics[0].line, 3);

  // a2.9: malformed three-line --previous JSON reports exact previous file path and EOF line 3.
  const badPrev = path.join(dir, "bad-previous.json");
  await fs.writeFile(badPrev, "{\n  \"captures\": [\n");
  let prevErr;
  try {
    await execFileAsync(
      process.execPath,
      [
        PAGE_CHECK_BIN,
        "--mode", "leak",
        "--route", "/components/j3button/",
        "--dist", fakeDist,
        "--out", path.join(dir, "out3"),
        "--previous", badPrev,
        "--json",
      ],
      { cwd: repoRoot },
    );
  } catch (err) {
    prevErr = err;
  }
  assert.ok(prevErr);
  assert.equal(prevErr.code, 2);
  const prevJson = JSON.parse(prevErr.stdout);
  assert.equal(prevJson.diagnostics[0].file, badPrev);
  assert.equal(prevJson.diagnostics[0].line, 3);

  // a1.9: withDeadline enforces timeout and runCleanupAll runs all steps even when one throws or hangs.
  await assert.rejects(
    () => withDeadline(new Promise(() => {}), 30, "stuck-op"),
    /Deadline exceeded during stuck-op/,
  );
  const ran = [];
  const errs = await runCleanupAll(
    [
      { label: "first-throws", fn: () => { ran.push("first"); throw new Error("boom"); } },
      { label: "second-hangs", fn: () => { ran.push("second"); return new Promise(() => {}); } },
      { label: "third-succeeds", fn: () => { ran.push("third"); } },
    ],
    40,
  );
  assert.deepEqual(ran.sort(), ["first", "second", "third"]);
  assert.equal(errs.length, 2);
});

test("A48.4 rejects leak-only, skipped, and zero-capture --previous baselines (a2.1)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-prev-reject-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  const leakSummary = path.join(dir, "leak-only.json");
  await fs.writeFile(
    leakSummary,
    JSON.stringify({
      ok: true,
      mode: "leak",
      component: "j3button",
      routeId: "j3button",
      captures: [],
      pageCompare: null,
    }),
  );
  assert.throws(() => loadPreviousPageSummary(leakSummary), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /leak-only/i);
    assert.equal(err.file, leakSummary);
    return true;
  });

  const skippedSummary = path.join(dir, "skipped.json");
  await fs.writeFile(
    skippedSummary,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "custom-route",
      routeId: "custom-route",
      captures: [],
      pageCompare: { skipped: true, captures: [] },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(skippedSummary), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /skipped/i);
    return true;
  });

  const emptySummary = path.join(dir, "empty.json");
  await fs.writeFile(
    emptySummary,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      routeId: "introduction",
      captures: [],
      pageCompare: { skipped: false, captures: [] },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(emptySummary), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /zero page-compare captures/i);
    return true;
  });
});

test("A55.1 localizes scrollLayer strictly to scroll-layer bounds and A61.3 stitches scrollport without repeating fixed header (a2.2, a2.3, a2.8)", async () => {
  const { PNG } = await import("pngjs");
  const layerA = { x: 240, y: 40, width: 1200, height: 2600 };
  const layerB = { x: 240, y: 40, width: 1200, height: 2600 };

  // All changes inside scroll layer -> scrollLayer qualifies.
  const insideOnly = resolveScrollLayerFlag({
    requested: true,
    v138ScrollLayerRect: layerA,
    siteScrollLayerRect: layerB,
    changedCoords: [[300, 100], [500, 900], [1400, 2500]],
  });
  assert.equal(insideOnly.scrollLayer, true);
  assert.equal(insideOnly.changedOutsideScrollLayer, 0);
  assert.equal(insideOnly.changedInsideScrollLayer, 3);

  // Even 1 changed pixel in app bar (y=10) or sidebar (x=100) denies scrollLayer exemption!
  const chromeChange = resolveScrollLayerFlag({
    requested: true,
    v138ScrollLayerRect: layerA,
    siteScrollLayerRect: layerB,
    changedCoords: [[300, 100], [100, 10]],
  });
  assert.equal(chromeChange.scrollLayer, false);
  assert.equal(chromeChange.changedOutsideScrollLayer, 1);
  assert.equal(countChangesOutsideRect([[300, 100], [100, 10]], intersectRects(layerA, layerB)), 1);

  // Missing scroll layer on one side denies scrollLayer exemption even when requested.
  const noLayer = resolveScrollLayerFlag({
    requested: true,
    v138ScrollLayerRect: layerA,
    siteScrollLayerRect: null,
    changedCoords: [[300, 100]],
  });
  assert.equal(noLayer.scrollLayer, false);

  // a2.3: composite full viewport (4x6 with 2px red fixed top bar + 2px blue left sidebar)
  // plus clipped scrollport tile (2x4) with cropTop=2 -> exact height 8, red top bar appears ONLY at y=0..1.
  const makeImg = (w, h, fn) => {
    const img = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        img.data.set(fn(x, y), (y * w + x) * 4);
      }
    }
    return PNG.sync.write(img);
  };
  const tile0 = makeImg(4, 6, (x, y) => {
    if (y < 2) return [229, 57, 53, 255]; // fixed top bar (red)
    if (x < 2) return [30, 60, 90, 255]; // fixed sidebar (blue)
    return [10, 20, 30, 255]; // top scrollport content
  });
  const tile1Clipped = makeImg(2, 4, (_x, y) =>
    y < 2 ? [10, 20, 30, 255] : [40, 200, 80, 255], // top 2 rows overlap, bottom 2 rows are new green content
  );
  const composite = PNG.sync.read(
    stitchVerticalPngs(
      [
        { png: tile0, offsetX: 0, offsetY: 0, cropTop: 0 },
        { png: tile1Clipped, offsetX: 2, offsetY: 6, cropTop: 2 },
      ],
      8,
      { width: 4, fillRgba: [5, 5, 5, 255] },
    ),
  );
  assert.equal(composite.width, 4);
  assert.equal(composite.height, 8);
  const pxAt = (x, y) => [...composite.data.slice((y * 4 + x) * 4, (y * 4 + x) * 4 + 4)];
  assert.deepEqual(pxAt(2, 0), [229, 57, 53, 255]); // red top bar at y=0
  assert.deepEqual(pxAt(2, 5), [10, 20, 30, 255]); // scrollport tile 0
  assert.deepEqual(pxAt(2, 6), [40, 200, 80, 255]); // cropped green content at y=6 (NOT red top bar!)
  assert.deepEqual(pxAt(2, 7), [40, 200, 80, 255]);
  assert.deepEqual(pxAt(0, 6), [5, 5, 5, 255]); // side rail below viewport fold filled with body bg

  // a2.8: capture.errorFile attributes v1.38 reference errors to the reference file rather than site HTML.
  const pageMap = await buildPageMap();
  const errVerdict = judgePageCaptures({
    routeEntry: pageMap.byId.introduction,
    captures: [
      {
        state: "page",
        profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
        error: "v1.38 reference load failed",
        errorFile: "docs-site-v1.38.html",
        differences: [],
        pixels: { changed: 0 },
      },
    ],
    file: "dist/introduction/index.html",
  });
  assert.equal(errVerdict.pass, false);
  assert.equal(errVerdict.diagnostics[0].file, "docs-site-v1.38.html");

  // a2.9: jsonErrorLine maps unexpected EOF to the exact last line.
  let eofErr;
  const threeLines = "{\n  \"a\": 1,\n";
  try {
    JSON.parse(threeLines);
  } catch (err) {
    eofErr = err;
  }
  assert.equal(jsonErrorLine(threeLines, eofErr), 3);
});

test("A52 standalone cleanup timeout keeps reporting alive and real CLI --timeout emits JSON (a2.10)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-timeout-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  // 1. Standalone Node process with a wedged cleanup step must stay alive until timeout and emit JSON.
  const modUrl = new URL("../site/lib/page-check.mjs", import.meta.url).href;
  const probe = await execFileAsync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { runCleanupAll } from ${JSON.stringify(modUrl)};
       const errs = await runCleanupAll([{ label: "wedged", fn: () => new Promise(() => {}) }], 60);
       process.stdout.write(JSON.stringify({ ok: false, errs }));`,
    ],
    { cwd: repoRoot, timeout: 10_000 },
  );
  const probeJson = JSON.parse(probe.stdout);
  assert.equal(probeJson.errs.length, 1);
  assert.equal(probeJson.errs[0].label, "wedged");
  assert.match(probeJson.errs[0].error, /Deadline exceeded during cleanup:wedged/);

  // 2. Real scripts/tooling/page-check.mjs CLI under tight --timeout emits valid JSON and exits cleanly.
  const fakeDist = path.join(dir, "dist");
  await fs.mkdir(path.join(fakeDist, "components/j3button"), { recursive: true });
  await fs.writeFile(path.join(fakeDist, "components/j3button/index.html"), "<!doctype html><main></main>");
  let timeoutErr;
  try {
    await execFileAsync(
      process.execPath,
      [
        PAGE_CHECK_BIN,
        "--mode", "leak",
        "--route", "/components/j3button/",
        "--dist", fakeDist,
        "--out", path.join(dir, "out"),
        "--widths", "1440",
        "--dpr", "1",
        "--scale", "1",
        "--timeout", "50",
        "--json",
      ],
      { cwd: repoRoot, timeout: 15_000 },
    );
  } catch (err) {
    timeoutErr = err;
  }
  assert.ok(timeoutErr, "Expected tight --timeout to terminate with non-zero exit");
  assert.equal(timeoutErr.code, 1);
  const timeoutJson = JSON.parse(timeoutErr.stdout);
  assert.equal(timeoutJson.ok, false);
  assert.match(timeoutJson.diagnostics[0].message, /Deadline exceeded/);
});

test("A48.4 rejects component-parity summaries, all-error baselines, and mismatched arrays; A61 rejects unmarked component fallback; bounded handle dispose and single-decode diffImages (a3.2, a3.3, a3.4, a3.7)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const { PNG } = await import("pngjs");
  const { buildLeakSpecimenSelectors, diffImages, disposeHandleBounded } = await import(
    "../scripts/tooling/page-check.mjs"
  );
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a3-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  // a3.4: component parity summary (state !== "page", e.g. J3Wizard first/busy/final) MUST be refused.
  const compParity = path.join(dir, "j3wizard-summary.json");
  await fs.writeFile(
    compParity,
    JSON.stringify({
      component: "j3wizard",
      environment: { browser: "136.0.7103.25" },
      captures: [
        {
          state: "first",
          status: "raster-only",
          rasterOnly: true,
          pass: true,
          profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
          differences: [],
          rectDeltas: [],
          allowed: [],
          unexpected: [],
          facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 2 },
          pixels: { changed: 10, maxChannelDelta: 2, v138Size: "400x200", kitSize: "400x200" },
        },
      ],
    }),
  );
  assert.throws(() => loadPreviousPageSummary(compParity), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /expected "page"/i);
    return true;
  });

  // a3.4: all-error page summary MUST be refused (zero completed comparable captures).
  const allErrSummary = path.join(dir, "all-error.json");
  await fs.writeFile(
    allErrSummary,
    JSON.stringify({
      ok: false,
      mode: "page",
      component: "introduction",
      routeId: "introduction",
      pageCompare: {
        pass: false,
        captures: [
          {
            state: "page",
            profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
            error: "Site route failed",
            differences: [],
            pixels: { changed: 0 },
          },
        ],
      },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(allErrSummary), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /zero completed comparable page captures/i);
    return true;
  });

  // a3.4: inconsistent captures vs pageCompare.captures lengths MUST be refused.
  const mismatchSummary = path.join(dir, "mismatch.json");
  await fs.writeFile(
    mismatchSummary,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      captures: [],
      pageCompare: {
        captures: [{ state: "page", profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } }],
      },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(mismatchSummary), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /disagree/i);
    return true;
  });

  // a3.2: buildLeakSpecimenSelectors NEVER falls back to generic [data-j3-component="J3Button"]
  // when a state shares its kit selector or is unmarked.
  const btnSpec = {
    kit: { component: "J3Button" },
    states: {
      "alone-primary-rest": { kit: "#pb-primary" },
      "alone-primary-hover": { kit: "#pb-primary" },
      "disabled-secondary-rest": { kit: "#pb-disabled-secondary" },
    },
  };
  const sharedSel = buildLeakSpecimenSelectors(btnSpec, "alone-primary-hover", btnSpec.states["alone-primary-hover"], null);
  assert.deepEqual(sharedSel, ['[data-j3-component="J3Button"][data-j3-state="alone-primary-hover"]']);
  assert.ok(!sharedSel.includes('[data-j3-component="J3Button"]'));

  const uniqueSel = buildLeakSpecimenSelectors(btnSpec, "disabled-secondary-rest", btnSpec.states["disabled-secondary-rest"], null);
  assert.deepEqual(uniqueSel, [
    '[data-j3-component="J3Button"][data-j3-state="disabled-secondary-rest"]',
    "#pb-disabled-secondary",
  ]);
  assert.ok(!uniqueSel.includes('[data-j3-component="J3Button"]'));

  // a3.3: disposeHandleBounded returns promptly when handle.dispose() hangs forever.
  const t0 = Date.now();
  await disposeHandleBounded({ dispose: () => new Promise(() => {}) }, 60, withDeadline);
  assert.ok(Date.now() - t0 < 2000, "disposeHandleBounded must not hang on stuck dispose()");

  // a3.7: single-decode diffImages computes exact inside/outside scroll-layer counts.
  const makeSolid = (w, h, rgba) => {
    const img = new PNG({ width: w, height: h });
    for (let i = 0; i < img.data.length; i += 4) img.data.set(rgba, i);
    return img;
  };
  const imgA = makeSolid(4, 4, [0, 0, 0, 255]);
  const imgB = makeSolid(4, 4, [0, 0, 0, 255]);
  imgB.data.set([255, 0, 0, 255], (0 * 4 + 0) * 4); // outside scroll layer (0,0)
  imgB.data.set([0, 255, 0, 255], (2 * 4 + 2) * 4); // inside scroll layer (2,2)
  const diffRes = diffImages(PNG.sync.write(imgA), PNG.sync.write(imgB), {
    PNG,
    scrollLayerRegion: { x: 1, y: 1, width: 3, height: 3 },
  });
  assert.equal(diffRes.changed, 2);
  assert.equal(diffRes.changedInsideScrollLayer, 1);
  assert.equal(diffRes.changedOutsideScrollLayer, 1);
  assert.equal(diffRes.maxChannelDelta, 255);
});

test("A48.4 rejects equal-length disagreeing capture arrays; A52 resolves exact JSON key/item lines and exhausted-budget promises never trigger unhandled rejections (a4.1, a4.2, a4.3, a4.4)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const { findJsonArrayItemLine, findJsonKeyLine } = await import("../scripts/tooling/page-check.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a4-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  // a4.2: equal-length arrays where pageCompare.captures is valid but top-level captures disagrees MUST be refused.
  const validPageCap = {
    state: "page",
    status: "raster-only",
    rasterOnly: true,
    pass: true,
    profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
    differences: [],
    rectDeltas: [],
    allowed: [],
    unexpected: [],
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 3 },
    pixels: { changed: 25, maxChannelDelta: 3, v138Size: "1800x1125", kitSize: "1800x1125" },
  };
  const errPageCap = { ...validPageCap, error: "errored top-level copy" };
  const disagreePath = path.join(dir, "disagree.json");
  await fs.writeFile(
    disagreePath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [errPageCap],
      pageCompare: { pass: true, captures: [validPageCap] },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(disagreePath), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /disagree/i);
    return true;
  });

  // a4.3: findJsonKeyLine resolves numeric site.url on its own line (line 4), not parent "site" (line 2).
  const numericUrlJson = '{\n  "site": {\n    "base": "/theme/",\n    "url": 123\n  }\n}';
  const siteObjIdx = numericUrlJson.indexOf("{", numericUrlJson.indexOf('"site"'));
  assert.equal(findJsonKeyLine(numericUrlJson, "url", 2, siteObjIdx), 4);

  // a4.3: findJsonArrayItemLine resolves components: [null] item 0 on line 3 and item 1 on line 4.
  const badCompsJson = '{\n  "components": [\n    null,\n    { "id": "bad" }\n  ]\n}';
  assert.equal(findJsonArrayItemLine(badCompsJson, "components", 0), 3);
  assert.equal(findJsonArrayItemLine(badCompsJson, "components", 1), 4);

  // a4.1: verify no + 1 overflow/single-viewport shortcut remains in page-check.mjs.
  const binSrc = await fs.readFile(PAGE_CHECK_BIN, "utf8");
  assert.doesNotMatch(binSrc, /clientHeight\s*\+\s*1/);

  // a4.4: exhausted-budget withDeadline observes an already-started rejecting promise safely.
  let unhandled = false;
  const onUnhandled = () => {
    unhandled = true;
  };
  process.on("unhandledRejection", onUnhandled);
  try {
    await assert.rejects(
      () => withDeadline(Promise.reject(new Error("late failure")), 0, "exhausted-op"),
      /Deadline exceeded before exhausted-op/,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(unhandled, false);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});

test("A61.3 behavioral replay covers both 42px and 43px DPR 1.25 inner-scroller geometries, catches 1-row gaps, and captures 901px documents; A48.4 rejects bare page stubs and malformed captures fields (a5.1, a5.2, a5.3)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const { PNG } = await import("pngjs");
  const { captureFullScrollablePng } = await import("../scripts/tooling/page-check.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a5-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  const makePng = (w, h, rgba = [10, 20, 30, 255]) => {
    const img = new PNG({ width: w, height: h });
    for (let i = 0; i < img.data.length; i += 4) img.data.set(rgba, i);
    return PNG.sync.write(img);
  };

  const makeMockScrollPage = ({
    isDocument = false,
    viewportWidth = 1440,
    viewportHeight = 900,
    clipX = 240,
    clipY = 43,
    clipWidth = 1200,
    clipHeight = 857,
    scrollHeight = 2702,
    dpr = 1.25,
    jumpOffset = 0,
  }) => {
    let currentScroll = 0;
    const maxScroll = Math.max(0, scrollHeight - clipHeight);
    let fullPageCalled = false;
    return {
      get fullPageCalled() {
        return fullPageCalled;
      },
      async evaluate(_fn, arg) {
        if (arg && typeof arg === "object" && "maxCssHeight" in arg) {
          return {
            isDocument,
            viewportWidth,
            viewportHeight,
            clipX,
            clipY,
            clipWidth,
            clipHeight,
            clientHeight: clipHeight,
            scrollHeight,
            clampedHeight: Math.min(scrollHeight, arg.maxCssHeight),
            truncated: scrollHeight > arg.maxCssHeight,
            fillRgba: [0, 0, 0, 255],
          };
        }
        if (arg && typeof arg === "object" && "y" in arg) {
          const requested = arg.y > 0 && jumpOffset ? arg.y + jumpOffset : arg.y;
          currentScroll = Math.max(0, Math.min(maxScroll, requested));
          return currentScroll;
        }
        if (typeof arg === "string") {
          return currentScroll;
        }
        return undefined; // settle()
      },
      async screenshot(opts = {}) {
        if (opts.fullPage) {
          fullPageCalled = true;
          return makePng(Math.round(viewportWidth * dpr), Math.round(scrollHeight * dpr));
        }
        if (opts.clip) {
          return makePng(Math.floor(opts.clip.width * dpr), Math.floor(opts.clip.height * dpr));
        }
        return makePng(Math.round(viewportWidth * dpr), Math.round(viewportHeight * dpr));
      },
    };
  };

  // a5.1 case 1: clipY=43, clipHeight=857, scrollHeight=2702, DPR=1.25 (1071-row tiles, maxScroll=1845 -> 3377 content rows, canvas 54+3377=3431).
  const page43 = makeMockScrollPage({ clipY: 43, clipHeight: 857, scrollHeight: 2702, dpr: 1.25 });
  const res43 = await captureFullScrollablePng(page43, {
    rootSelector: "main",
    dpr: 1.25,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(res43.belowFoldCovered, true);
  assert.equal(res43.coverageError, null);
  const img43 = PNG.sync.read(res43.png);
  assert.equal(img43.height, res43.scrollLayerRect.y + res43.scrollLayerRect.height);
  assert.equal(img43.height, 3431);

  // a5.1 case 2: clipY=42, clipHeight=858, scrollHeight=2702, DPR=1.25.
  const page42 = makeMockScrollPage({ clipY: 42, clipHeight: 858, scrollHeight: 2702, dpr: 1.25 });
  const res42 = await captureFullScrollablePng(page42, {
    rootSelector: "main",
    dpr: 1.25,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(res42.belowFoldCovered, true);
  assert.equal(res42.coverageError, null);
  const img42 = PNG.sync.read(res42.png);
  assert.equal(img42.height, res42.scrollLayerRect.y + res42.scrollLayerRect.height);

  // a5.1 case 3 + a6.4: exact 1-device-row gap at DPR 1 MUST fail belowFoldCovered. The tiles overlap by 2 px, so
  // landing 3 px too far leaves one row out.
  const pageGap = makeMockScrollPage({ clipY: 40, clipHeight: 860, scrollHeight: 2675, dpr: 1, jumpOffset: 3 });
  const resGap = await captureFullScrollablePng(pageGap, {
    rootSelector: "main",
    dpr: 1,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(resGap.belowFoldCovered, false);
  assert.match(resGap.coverageError, /skipped 1 device rows/i);

  // Landing 1 px too far, as Chromium does at 412 px, leaves nothing out, and the joined picture has its full height.
  const pageLate = makeMockScrollPage({ clipY: 40, clipHeight: 860, scrollHeight: 2675, dpr: 1, jumpOffset: 1 });
  const resLate = await captureFullScrollablePng(pageLate, {
    rootSelector: "main",
    dpr: 1,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(resLate.belowFoldCovered, true);
  assert.equal(resLate.coverageError, null);
  assert.equal(PNG.sync.read(resLate.png).height, 40 + 2675);

  // a5.1 case 4: 901 CSS px document in 900 px viewport MUST use fullPage screenshot, NOT single-viewport shortcut.
  const page901 = makeMockScrollPage({
    isDocument: true,
    viewportHeight: 900,
    clipX: 0,
    clipY: 0,
    clipWidth: 1440,
    clipHeight: 900,
    scrollHeight: 901,
    dpr: 1,
  });
  const res901 = await captureFullScrollablePng(page901, {
    rootSelector: "main",
    dpr: 1,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(page901.fullPageCalled, true);
  assert.equal(res901.belowFoldCovered, true);
  assert.equal(PNG.sync.read(res901.png).height, 901);

  // A page in its own scroller is joined from screens, so 23,237 px is captured whole; past 32,000 px it is refused.
  const captureTall = (options) => captureFullScrollablePng(makeMockScrollPage({ viewportWidth: 40, clipX: 0, clipY: 40, clipWidth: 40, clipHeight: 860, dpr: 1, ...options }), {
    rootSelector: "main", dpr: 1, remaining: () => 10_000, withDeadline, stitchVerticalPngs, PNG,
  });
  const tall = await captureTall({ scrollHeight: 23_237 });
  assert.equal(tall.belowFoldCovered, true);
  assert.equal(tall.coverageError, null);
  assert.equal(PNG.sync.read(tall.png).height, 40 + 23_237);
  const tooTall = await captureTall({ scrollHeight: 32_001 });
  assert.equal(tooTall.belowFoldCovered, false);
  assert.match(tooTall.coverageError, /Inner scrollHeight 32001px exceeds capture limit 32000px/);
  // One browser screenshot stops near 16,384 px, so a scrolling document keeps the lower limit.
  const tallDocument = await captureTall({ isDocument: true, clipY: 0, clipHeight: 900, scrollHeight: 16_001 });
  assert.equal(tallDocument.belowFoldCovered, false);
  assert.match(tallDocument.coverageError, /Document scrollHeight 16001px exceeds capture limit 16000px/);

  // a5.2: bare { state: "page" } without profile, facts, or pixel comparison MUST be refused.
  const bareStubPath = path.join(dir, "bare-stub.json");
  await fs.writeFile(
    bareStubPath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [{ state: "page" }],
    }),
  );
  assert.throws(() => loadPreviousPageSummary(bareStubPath), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /captures\[0\] is missing a valid profile/i);
    return true;
  });

  // a5.2: malformed top-level captures object MUST be refused even when pageCompare.captures is an array.
  const badTopCapturesPath = path.join(dir, "bad-top-captures.json");
  await fs.writeFile(
    badTopCapturesPath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: { malformed: true },
      pageCompare: {
        pass: true,
        captures: [
          {
            state: "page",
            profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
            differences: [],
            facts: { valuesEqual: true, rectsEqual: true },
            pixels: { changed: 10, maxChannelDelta: 2, v138Size: "1800x1125", kitSize: "1800x1125" },
          },
        ],
      },
    }),
  );
  assert.throws(() => loadPreviousPageSummary(badTopCapturesPath), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /top-level captures must be an array/i);
    return true;
  });
});

test("A61.3 verifies row-exact seam continuity at clipY=42/clipHeight=854/DPR=1.25; A48.4 validates every row and pixel bounds while separating error rows; A52 scopes direct JSON keys to offending object (a6.1, a6.2, a6.3, a6.4)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const { PNG } = await import("pngjs");
  const {
    captureFullScrollablePng,
    validateComponentContractData,
    validateComponentsExportData,
  } = await import("../scripts/tooling/page-check.mjs");
  const { fileRefusal } = await import("../site/lib/page-check.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a6-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  // a6.1: clipY=42, clipHeight=854, scrollHeight=2702, DPR=1.25 (tile0Clip=1067 rows, seam at y=53+1067=1120).
  // Encode every content row r as [r & 255, (r >> 8) & 255, 200, 255] and non-content rail as [255, 0, 255, 255].
  const dpr = 1.25;
  const clipX = 240;
  const clipY = 42;
  const clipWidth = 40;
  const clipHeight = 854;
  const scrollHeight = 2702;
  const viewportWidth = 300;
  const viewportHeight = 900;
  let currentScroll = 0;
  const maxScroll = scrollHeight - clipHeight;

  const seamPage = {
    async evaluate(_fn, arg) {
      if (arg && typeof arg === "object" && "maxCssHeight" in arg) {
        return {
          isDocument: false,
          viewportWidth,
          viewportHeight,
          clipX,
          clipY,
          clipWidth,
          clipHeight,
          clientHeight: clipHeight,
          scrollHeight,
          clampedHeight: Math.min(scrollHeight, arg.maxCssHeight),
          truncated: scrollHeight > arg.maxCssHeight,
          fillRgba: [255, 0, 255, 255],
        };
      }
      if (arg && typeof arg === "object" && "y" in arg) {
        currentScroll = Math.max(0, Math.min(maxScroll, arg.y));
        return currentScroll;
      }
      if (typeof arg === "string") return currentScroll;
      return undefined;
    },
    async screenshot(opts = {}) {
      if (opts.clip) {
        const w = Math.floor(opts.clip.width * dpr);
        const h = Math.floor(opts.clip.height * dpr); // 1067 for 854 * 1.25
        const startRow = Math.round(currentScroll * dpr);
        const img = new PNG({ width: w, height: h });
        for (let y = 0; y < h; y += 1) {
          const contentRow = startRow + y;
          const rgba = [contentRow & 255, (contentRow >> 8) & 255, 200, 255];
          for (let x = 0; x < w; x += 1) img.data.set(rgba, (y * w + x) * 4);
        }
        return PNG.sync.write(img);
      }
      // Full viewport painted in rail magenta [255, 0, 255, 255] everywhere so any leaked rail row is caught!
      const w = Math.round(viewportWidth * dpr);
      const h = Math.round(viewportHeight * dpr);
      const img = new PNG({ width: w, height: h });
      for (let i = 0; i < img.data.length; i += 4) img.data.set([255, 0, 255, 255], i);
      return PNG.sync.write(img);
    },
  };

  const seamRes = await captureFullScrollablePng(seamPage, {
    rootSelector: "main",
    dpr,
    remaining: () => 10_000,
    withDeadline,
    stitchVerticalPngs,
    PNG,
  });
  assert.equal(seamRes.belowFoldCovered, true);
  assert.equal(seamRes.coverageError, null);
  const stitched = PNG.sync.read(seamRes.png);
  const clipXDev = Math.round(clipX * dpr);
  const clipYDev = Math.round(clipY * dpr); // 53
  assert.equal(stitched.height, clipYDev + seamRes.scrollLayerRect.height);
  const contentPx = (y) => {
    const off = (y * stitched.width + clipXDev + 1) * 4;
    return [...stitched.data.slice(off, off + 4)];
  };
  // Verify rows across the seam (y=1119 -> row 1066, y=1120 -> row 1067, y=1121 -> row 1068) and final row!
  for (const r of [0, 1066, 1067, 1068, seamRes.scrollLayerRect.height - 1]) {
    assert.deepEqual(
      contentPx(clipYDev + r),
      [r & 255, (r >> 8) & 255, 200, 255],
      `Row y=${clipYDev + r} (content row ${r}) must match exact content signature, not rail magenta`,
    );
  }

  // a6.2 case 1: one genuine row + one profiled stub MUST be refused on captures[1].
  const genuine125 = {
    state: "page",
    status: "raster-only",
    rasterOnly: true,
    pass: true,
    profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
    differences: [],
    rectDeltas: [],
    allowed: [],
    unexpected: [],
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 2 },
    pixels: { changed: 20, maxChannelDelta: 2, v138Size: "1800x1125", kitSize: "1800x1125" },
  };
  const mixedStubPath = path.join(dir, "mixed-stub.json");
  await fs.writeFile(
    mixedStubPath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [genuine125, { state: "page", profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 } }],
    }),
  );
  assert.throws(() => loadPreviousPageSummary(mixedStubPath), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /captures\[1\]/i);
    return true;
  });

  // a6.2 case 2: 1x1 vs 1x1 claiming 100 changed pixels MUST be refused.
  const impossiblePixelsPath = path.join(dir, "impossible-pixels.json");
  await fs.writeFile(
    impossiblePixelsPath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [
        {
          state: "page",
          profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
          differences: [],
          facts: { valuesEqual: true, rectsEqual: true },
          pixels: { changed: 100, v138Size: "1x1", kitSize: "1x1" },
        },
      ],
    }),
  );
  assert.throws(() => loadPreviousPageSummary(impossiblePixelsPath), (err) => {
    assert.ok(err instanceof Refusal);
    assert.match(err.message, /exceeding image area 1/i);
    return true;
  });

  // a6.2 case 3: genuine 1.25 row + explicit error 1.5 row is preserved separately and NOT counted as measured coverage!
  const withErrorRowPath = path.join(dir, "with-error-row.json");
  await fs.writeFile(
    withErrorRowPath,
    JSON.stringify({
      ok: false,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [
        genuine125,
        { state: "page", profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 }, error: "navigation timeout" },
      ],
    }),
  );
  const loadedWithErr = loadPreviousPageSummary(withErrorRowPath);
  assert.equal(loadedWithErr.captures.length, 1);
  assert.equal(loadedWithErr.errorCaptures.length, 1);
  const pageMap = await buildPageMap();
  const covJudge = judgePageCaptures({
    routeEntry: pageMap.byId.introduction,
    captures: [
      { ...genuine125, pixels: { ...genuine125.pixels, changed: 25 } },
      { ...genuine125, profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 }, pixels: { changed: 30, maxChannelDelta: 2, v138Size: "2160x1350", kitSize: "2160x1350" } },
    ],
    browser: "136.0.7103.25",
    previous: loadedWithErr,
    file: "dist/introduction/index.html",
  });
  assert.equal(covJudge.rasterOnly.compared, true);
  assert.equal(covJudge.rasterOnly.coverageChanged, true);

  // a6.3 case 1: removing J3Provider's docsUrl points to J3Provider's opening line, NOT J3ScrollArea's docsUrl!
  const compsText = [
    "{",
    '  "components": [',
    "    {", // line 3: J3Provider opening brace
    '      "id": "j3provider",',
    '      "name": "J3Provider",',
    '      "group": "Layout / Page",',
    '      "markdownUrl": "https://j3w1.github.io/theme/components/j3provider.md"',
    "    },",
    "    {", // line 9: J3ScrollArea opening brace
    '      "id": "j3scrollarea",',
    '      "name": "J3ScrollArea",',
    '      "group": "Layout / Arrange",',
    '      "docsUrl": "https://j3w1.github.io/theme/components/j3scrollarea/",', // line 13
    '      "markdownUrl": "https://j3w1.github.io/theme/components/j3scrollarea.md"',
    "    }",
    "  ]",
    "}",
  ].join("\n");
  assert.throws(
    () =>
      validateComponentsExportData(JSON.parse(compsText), compsText, "https://j3w1.github.io/theme/", {
        fileRefusal,
      }),
    (err) => {
      assert.equal(err.file, "exports/ui/components.json");
      assert.equal(err.line, 3, "Missing docsUrl on J3Provider must point to J3Provider line 3, not J3ScrollArea line 13");
      return true;
    },
  );

  // a6.3 case 2: removing component.props when a nested "props" array exists points to "component" line, NOT nested "props"!
  const contractText = [
    "{",
    '  "component": {', // line 2
    '    "name": "J3Button",',
    '    "examples": [',
    '      { "props": ["nested-not-component-props"] }', // line 5
    "    ]",
    "  }",
    "}",
  ].join("\n");
  assert.throws(
    () =>
      validateComponentContractData(
        JSON.parse(contractText),
        contractText,
        "exports/ui/contracts/j3button.json",
        "J3Button",
        { fileRefusal },
      ),
    (err) => {
      assert.equal(err.file, "exports/ui/contracts/j3button.json");
      assert.equal(err.line, 2, "Missing component.props must point to component line 2, not nested props line 5");
      return true;
    },
  );
});

test("A48.4 filters error/notComparable rows symmetrically across current and previous runs; A52 refuses to scan past non-object tokens and points to object opening brace across split lines (a7.1, a7.2)", async (t) => {
  const fs = await import("node:fs/promises");
  const os = await import("node:os");
  const { findDirectObjectKeyLine, validateComponentContractData } = await import(
    "../scripts/tooling/page-check.mjs"
  );
  const { fileRefusal } = await import("../site/lib/page-check.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "page-check-a7-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  const pageMap = await buildPageMap();
  const genuine125 = {
    state: "page",
    status: "raster-only",
    rasterOnly: true,
    pass: true,
    profile: { width: 1440, touch: false, dpr: 1.25, scale: 1 },
    differences: [],
    rectDeltas: [],
    allowed: [],
    unexpected: [],
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 2 },
    pixels: { changed: 20, maxChannelDelta: 2, v138Size: "1800x1125", kitSize: "1800x1125" },
  };
  const genuine150 = {
    ...genuine125,
    profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 },
    pixels: { changed: 30, maxChannelDelta: 2, v138Size: "2160x1350", kitSize: "2160x1350" },
  };
  const timeout150 = {
    state: "page",
    profile: { width: 1440, touch: false, dpr: 1.5, scale: 1 },
    error: "navigation timeout",
    differences: [],
    pixels: { changed: 0 },
  };

  // a7.1 case 1: previously both 1.25 & 1.5 measured; now 1.5 times out -> coverageChanged MUST be true, deltaCount=-1!
  const prevTwoPath = path.join(dir, "prev-two.json");
  await fs.writeFile(
    prevTwoPath,
    JSON.stringify({
      ok: true,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [genuine125, genuine150],
    }),
  );
  const prevTwo = loadPreviousPageSummary(prevTwoPath);
  const curTimeout = judgePageCaptures({
    routeEntry: pageMap.byId.introduction,
    captures: [
      { ...genuine125, pixels: { ...genuine125.pixels, changed: 20 } },
      timeout150,
    ],
    browser: "136.0.7103.25",
    previous: prevTwo,
    file: "dist/introduction/index.html",
  });
  assert.equal(curTimeout.pass, false);
  assert.equal(curTimeout.captures.length, 2, "all rows preserved in captures");
  assert.equal(curTimeout.rasterOnly.compared, true);
  assert.equal(curTimeout.rasterOnly.coverageChanged, true);
  assert.equal(curTimeout.rasterOnly.deltaCount, -1);

  // a7.1 case 2: same 1.5 timeout in BOTH previous and current runs -> measured coverage is identical (coverageChanged=false, deltaCount=0)!
  const prevWithTimeoutPath = path.join(dir, "prev-timeout.json");
  await fs.writeFile(
    prevWithTimeoutPath,
    JSON.stringify({
      ok: false,
      mode: "page",
      component: "introduction",
      environment: { browser: "136.0.7103.25" },
      captures: [genuine125, timeout150],
    }),
  );
  const prevWithTimeout = loadPreviousPageSummary(prevWithTimeoutPath);
  const bothTimeout = judgePageCaptures({
    routeEntry: pageMap.byId.introduction,
    captures: [
      { ...genuine125, pixels: { ...genuine125.pixels, changed: 20 } },
      timeout150,
    ],
    browser: "136.0.7103.25",
    previous: prevWithTimeout,
    file: "dist/introduction/index.html",
  });
  assert.equal(bothTimeout.pass, false);
  assert.equal(bothTimeout.captures.length, 2);
  assert.equal(bothTimeout.rasterOnly.compared, true);
  assert.equal(bothTimeout.rasterOnly.coverageChanged, false);
  assert.equal(bothTimeout.rasterOnly.deltaCount, 0);

  // a7.2 case 1: non-object token (null on line 3) MUST NOT scan forward to next family's files on line 5!
  const badFamilyText = [
    "{",
    '  "families": [',
    "    null,", // line 3
    "    {", // line 4
    '      "files": []', // line 5
    "    }",
    "  ]",
    "}",
  ].join("\n");
  const nullOffset = badFamilyText.indexOf("null");
  assert.equal(findDirectObjectKeyLine(badFamilyText, nullOffset, "files", 3), 3);

  // a7.2 case 2: split-line "component":\n  { opening brace on line 3 -> missing props points to line 3!
  const splitContractText = [
    "{",
    '  "component":', // line 2
    "  {", // line 3: object's actual opening brace
    '    "name": "J3Button"',
    "  }",
    "}",
  ].join("\n");
  assert.throws(
    () =>
      validateComponentContractData(
        JSON.parse(splitContractText),
        splitContractText,
        "exports/ui/contracts/j3button.json",
        "J3Button",
        { fileRefusal },
      ),
    (err) => {
      assert.equal(err.file, "exports/ui/contracts/j3button.json");
      assert.equal(err.line, 3, "Missing component.props must point to object opening brace on line 3");
      return true;
    },
  );
});

test("the leak check reads an enabled control's missing disabled attribute, and refuses any other missing value", async () => {
  const { missingCopyInput } = await import("../scripts/tooling/page-check.mjs");
  const spec = {
    label: { part: "label", text: true },
    disabled: { part: "root", attribute: "disabled" },
    name: { part: "root", attribute: "aria-label" },
  };
  assert.equal(missingCopyInput(spec, { label: "Motion", disabled: null, name: "Motion" }), null);
  assert.equal(missingCopyInput(spec, { label: "Motion", disabled: "", name: "Motion" }), null);
  assert.match(missingCopyInput(spec, { label: "Motion", disabled: null, name: null }), /kit\.copy\.name produced null \(attribute aria-label\)/);
  assert.match(missingCopyInput(spec, { disabled: null, name: "Motion" }), /kit\.copy\.label produced null \(textContent\)/);
  assert.equal(missingCopyInput(undefined, {}), null);
});

test("the page compare measures a page only after its height has stopped changing", async () => {
  const { requireSteady, waitForSteadyHeight } = await import("../scripts/tooling/page-check.mjs");
  const run = async (heightAt) => {
    let now = 0;
    const result = await waitForSteadyHeight(async () => heightAt(now), { sleep: async (ms) => { now += ms; } });
    return { ...result, waited: now };
  };
  assert.deepEqual(await run(() => 5874), { height: 5874, steady: true, waited: 1000 });
  // v1.38's Vue page: a sample arrives after 650 ms and the page gets 23 px shorter.
  assert.deepEqual(await run((ms) => (ms < 650 ? 5874 : 5851)), { height: 5851, steady: true, waited: 1700 });
  const restless = await run((ms) => ms);
  assert.deepEqual(restless, { height: 5000, steady: false, waited: 5000 });
  assert.deepEqual(requireSteady({ belowFoldCovered: true, coverageError: null }, { steady: true }), { belowFoldCovered: true, coverageError: null });
  const refused = requireSteady({ belowFoldCovered: true, coverageError: null }, restless);
  assert.equal(refused.belowFoldCovered, false);
  assert.match(refused.coverageError, /still changed/);
});

test("only the listed components may go without a parity file", async () => {
  const { NO_PARITY_FILE } = await import("../scripts/tooling/page-check.mjs");
  const { existsSync } = await import("node:fs");
  const { components } = JSON.parse(await (await import("node:fs/promises")).readFile(path.join(repoRoot, "exports/ui/components.json"), "utf8"));
  const without = components.map(({ name }) => name.toLowerCase()).filter((id) => !existsSync(path.join(repoRoot, `packages/ui/tests/parity/${id}.mjs`)));
  assert.deepEqual(without.sort(), [...NO_PARITY_FILE]);
});

const framePin = (overrides = {}) => ({ rect: [2, 1, 2, 2], changed: 3, v138Sha256: "a".repeat(64), kitSha256: "b".repeat(64), ...overrides });
const frameEntry = (overrides = {}) => ({
  id: "mark", cause: "The mark is drawn from another file.", ruling: "A389", removalTrigger: "permanent",
  profiles: { "w412-dpr1-s1": framePin() }, ...overrides,
});

test("the frame file refuses an entry without its facts, outside the top bar, or over another one (A396)", async () => {
  assert.equal(validateFrameList([frameEntry()]).length, 1);
  const profiles = (pin, name = "w412-dpr1-s1") => ({ profiles: { [name]: framePin(pin) } });
  const { cause, ...noCause } = frameEntry();
  assert.ok(cause);
  for (const [list, message] of [
    [[], /non-empty/], [{}, /non-empty/], [[noCause], /exactly id, cause/], [[{ ...frameEntry(), note: "x" }], /exactly id, cause/],
    [[frameEntry({ cause: " " })], /requires a cause/], [[frameEntry({ ruling: "yes" })], /A-number/],
    [[frameEntry({ removalTrigger: "5.0.0 is dated" })], /removalTrigger/], [[frameEntry({ profiles: {} })], /name its profiles/],
    [[frameEntry(profiles({}, "w413-dpr1-s1"))], /not one the page compare takes/],
    ...["w1600-dpr1-s1", "w1440-touch-dpr1-s1", "w1440-dpr2-s1", "w1440-dpr1-s2"].map((name) => [[frameEntry(profiles({}, name))], /not one the page compare takes/]), [[frameEntry(profiles({ note: "x" }))], /exactly rect/],
    [[frameEntry(profiles({ rect: [2, 1, 0, 2] }))], /whole px/], [[frameEntry(profiles({ rect: [2, 1.5, 2, 2] }))], /whole px/],
    [[frameEntry(profiles({ rect: [2, 39, 2, 2] }))], /inside the top bar/], [[frameEntry(profiles({ rect: [411, 1, 2, 2] }))], /inside the top bar/],
    [[frameEntry(profiles({ changed: 5 }))], /does not fit/], [[frameEntry(profiles({ changed: 0 }))], /does not fit/],
    [[frameEntry(profiles({ kitSha256: "b" }))], /64-hex/],
    [[frameEntry(), frameEntry()], /duplicate id/], [[frameEntry(), frameEntry({ id: "key", ...profiles({ rect: [3, 2, 4, 4] }) })], /overlap at w412/],
  ]) assert.throws(() => validateFrameList(list, { file: "f.json" }), message);
  // Side by side is no overlap.
  assert.equal(validateFrameList([frameEntry(), frameEntry({ id: "key", ...profiles({ rect: [4, 1, 2, 2] }) })]).length, 2);

  // The one touch picture of the site quality run (A494).
  assert.equal(validateFrameList([frameEntry(profiles({}, "w412-touch-dpr1-s1"))]).length, 1);

  const committed = await readJson("tests/page-allow/_frame.json");
  validateFrameList(committed);
  assert.deepEqual(committed.map(({ id, ruling, removalTrigger }) => [id, ruling, removalTrigger]), [
    ["j3w1-mark", "A389", "permanent"], ["search-key-box", "A389", "permanent"], ["github-mark", "A393", "permanent"],
    ["breadcrumb", "A491", "permanent"],
  ]);
  assert.doesNotMatch(JSON.stringify(committed), /"0{64}"/, "every checksum is measured");
});

const BOX_PROFILES = ["w1440-dpr1-s1", "w1280-dpr1-s1", "w1024-dpr1-s1", "w412-dpr1-s1", "w412-touch-dpr1-s1"];
const boxEntry = (pin = {}, overrides = {}) => ({
  ...frameEntry({ id: "breadcrumb", cause: "The docs use J3Breadcrumbs.", ruling: "A491" }), kind: "box", page: "j3badge",
  profiles: Object.fromEntries(BOX_PROFILES.map((name) => [name, framePin({ rect: [2, 42, 3, 2], ...pin })])), ...overrides,
});

test("the box kind is for the breadcrumb alone, below the top bar, with a pin at every width (A491)", () => {
  assert.equal(validateFrameList([frameEntry(), boxEntry()]).length, 2);
  const { page, ...noPage } = boxEntry();
  assert.ok(page);
  const { "w1024-dpr1-s1": gone, ...three } = boxEntry().profiles;
  const { "w412-touch-dpr1-s1": touch, ...mouse } = boxEntry().profiles;
  assert.ok(gone && touch);
  for (const [entry, message] of [
    [boxEntry({}, { id: "footer" }), /only \(A491\)/], [boxEntry({}, { page: "introduction" }), /only \(A491\)/], [noPage, /exactly id, cause.*page/],
    [boxEntry({}, { kind: "area" }), /exactly id, cause/], [{ ...frameEntry(), page: "j3badge" }, /exactly id, cause/],
    [boxEntry({}, { profiles: three }), /a pin at every width/], [boxEntry({}, { profiles: mouse }), /and on touch/], [boxEntry({ rect: [2, 39, 3, 2] }), /below the top bar/],
    [boxEntry({ kitSha256: ["a".repeat(64), "b".repeat(64)] }, { removalTrigger: "permanent" }), /must be one checksum/],
  ]) assert.throws(() => validateFrameList([entry], { file: "f.json" }), message);
});

const trailNames = (change = {}) => ({
  cause: "A382: two pages have names of their own.", ruling: "A382, A532",
  v138: ["Docs", "Patterns", "Old name"], kit: ["Docs", "Patterns", "New name"], ...change,
});
const namedBox = (forms = {}, chat = {}) => boxEntry({}, { names: { chat: trailNames(chat), forms: trailNames(forms) } });

test("the breadcrumb's own names are for Chat and Forms alone, each with both trails (A532)", async () => {
  assert.equal(validateFrameList([namedBox()]).length, 1);
  const { names } = namedBox();
  const { cause, ...noCause } = trailNames();
  assert.ok(cause);
  for (const [entry, message] of [
    [boxEntry({}, { names: { ...names, dashboards: trailNames() } }), /exactly chat, forms/], [boxEntry({}, { names: { chat: trailNames() } }), /exactly chat, forms/],
    [boxEntry({}, { names: {} }), /exactly chat, forms/], [boxEntry({}, { names: null }), /exactly chat, forms/],
    [boxEntry({}, { names: { ...names, forms: noCause } }), /must hold exactly cause/], [namedBox({ note: "x" }), /must hold exactly cause/],
    [namedBox({ cause: " " }), /requires a cause/], [namedBox({ ruling: "yes" }), /A-numbers/],
    [namedBox({ kit: [] }), /kit must list/], [namedBox({ v138: [] }), /v138 must list/], [namedBox({ v138: ["Docs", " "] }), /v138 must list/],
    [namedBox({ kit: trailNames().v138 }), /equal on both sides/], [{ ...frameEntry(), names }, /exactly id, cause/],
  ]) assert.throws(() => validateFrameList([entry], { file: "f.json" }), message);

  const committed = (await readJson("tests/page-allow/_frame.json")).find(({ id }) => id === "breadcrumb");
  const { byId } = await buildPageMap();
  for (const id of ["chat", "forms"]) {
    assert.ok(byId[id], id);
    assert.equal(committed.names[id].ruling, "A382, A532");
  }
});

test("a page with listed names loses its breadcrumb only when both sides show exactly those (A532)", async () => {
  const { PNG } = await import("pngjs");
  const plain = PNG.sync.write(new PNG({ width: 8, height: 48 }));
  const profile = { width: 1440, touch: false, dpr: 1, scale: 1 };
  const box = [2, 42, 3, 2];
  const { v138: old, kit } = trailNames();
  const check = ({ page = "forms", at = profile, v138 = old, ours = kit, ourBox = box } = {}) =>
    takeOffFrame(plain, plain, [namedBox()], at, { page, boxes: { v138: { box, levels: v138 }, site: { box: ourBox, levels: ours } } }).checks[0];
  for (const page of ["forms", "chat"]) assert.equal(check({ page }).removed, true, page);
  assert.equal(check({ page: "introduction", ours: old }).removed, true, "another page still needs equal names");
  for (const [change, why] of [
    [{ ours: ["Docs", "Patterns", "Newer name"] }, /trails listed/], [{ v138: ["Docs", "Patterns", "Older name"] }, /trails listed/],
    [{ ours: ["Patterns", "Docs", "New name"] }, /trails listed/], [{ ours: [...kit, "Extra"] }, /trails listed/],
    [{ ours: old }, /trails listed/], [{ v138: kit }, /trails listed/], [{ v138: kit, ours: old }, /trails listed/],
    [{ page: "introduction" }, /level names differ/], [{ ourBox: [2, 42, 3, 4] }, /its box is/], [{ ourBox: [2, 42.5, 3, 2] }, /its box is/],
  ]) {
    const kept = check(change);
    assert.equal(kept.removed, false, JSON.stringify(change));
    assert.match(kept.why, why);
  }
});

test("the breadcrumb comes off when its boxes and level names agree, and one page keeps its pins (A491)", async () => {
  const { PNG } = await import("pngjs");
  const picture = (points) => {
    const png = new PNG({ width: 8, height: 48 });
    for (let at = 0; at < png.data.length; at += 4) png.data.set([10, 20, 30, 255], at);
    for (const [x, y] of points) png.data.set([200, 0, 0, 255], (y * 8 + x) * 4);
    return PNG.sync.write(png);
  };
  const profile = { width: 1440, touch: false, dpr: 1, scale: 1 };
  const narrow = { ...profile, width: 412 };
  const [old, now] = [picture([[2, 42]]), picture([[3, 42], [4, 43]])];
  const trail = (change = {}) => ({ box: [2, 42, 3, 2], levels: ["Docs", "Badge"], ...change });
  const check = (site, { page = "introduction", at = profile, entry = boxEntry(), v138 = trail(), ours = trail() } = {}) =>
    takeOffFrame(old, site, [entry], at, { page, boxes: { v138, site: ours } });

  const taken = check(now);
  assert.deepEqual([taken.checks[0].removed, taken.checks[0].found.changed], [true, 3]);
  assert.equal(taken.v138Sha256, taken.kitSha256);
  // A changed pixel beside the box stays a difference.
  const beside = check(picture([[3, 42], [6, 42]]));
  assert.notEqual(beside.v138Sha256, beside.kitSha256);
  // Part of a pixel belongs to the box.
  assert.deepEqual(check(now, { v138: trail({ box: [2.5, 42.25, 2, 1.5] }), ours: trail({ box: [2.5, 42.25, 2, 1.5] }) }).checks[0].rect, [2, 42, 3, 2]);

  for (const [change, why] of [
    [{ ours: trail({ box: [2, 42, 3, 4] }) }, /its box is/], [{ ours: trail({ box: [2, 42.5, 3, 2] }) }, /its box is/],
    [{ ours: trail({ levels: ["Badge", "Docs"] }) }, /level names/], [{ ours: trail({ levels: ["Docs"] }) }, /level names/],
    [{ ours: null }, /once on our page/], [{ v138: null }, /once in v1\.38/], [{ v138: null, ours: null }, /either side/],
  ]) {
    const kept = check(now, change);
    assert.equal(kept.checks[0].removed, false);
    assert.match(kept.checks[0].why, why);
    assert.equal(kept.site, now);
  }
  // v1.38 leaves levels out on narrow screens, so the names count at 1440 only.
  assert.equal(check(now, { at: narrow, ours: trail({ levels: ["Docs"] }) }).checks[0].removed, true);

  // The named page: the measured pins pass, any other look fails.
  const [{ found, rect, why }] = check(now, { page: "j3badge" }).checks;
  assert.match(why, /pins/);
  assert.equal((await buildPageMap()).byId.j3badge?.id, "j3badge");
  // Without the page's id those pins would never be checked, so both compares must hand it over.
  for (const [file, id] of [["../scripts/tooling/page-check.mjs", "routeEntry.id"], ["../scripts/ci/rc-site-quality.mjs", "route.id"]]) {
    assert.match(readFileSync(new URL(file, import.meta.url), "utf8"), new RegExp(`takeOffFrame\\([^{]*\\{\\s*page: ${id.replace(".", "\\.")},`), file);
  }
  const pinned = boxEntry({ rect, ...found });
  assert.equal(check(now, { page: "j3badge", entry: pinned }).checks[0].removed, true);
  assert.equal(check(picture([[3, 42], [4, 42]]), { page: "j3badge", entry: pinned }).checks[0].removed, false);

  const routeEntry = (await buildPageMap()).byId.introduction;
  const report = (frame) => {
    const pageCompare = judgePageCaptures({
      routeEntry,
      captures: [{
        state: "page", profile, differences: [], rectDeltas: [], frame,
        releaseTexts: [{ place: "version switch", text: "5.0.0-alpha.0" }, { place: "version stamp", text: null }],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
        pixels: { changed: 0, maxChannelDelta: 0, v138Size: "8x48", kitSize: "8x48" },
      }],
    });
    return [pageCompare, formatPageCheckMarkdown({ ok: pageCompare.pass, mode: "page", route: "/introduction/", pageCompare })];
  };
  const [passed, text] = report(taken.checks);
  assert.equal(passed.pass, true);
  assert.match(text, /Taken off by the box rule at w1440-dpr1-s1: breadcrumb 3 px/);
  assert.doesNotMatch(text, /top bar/);
  assert.match(text, /Written into v1.38's page at w1440-dpr1-s1: version switch "5.0.0-alpha.0", version stamp removed/);
  const [failed, failure] = report(check(now, { ours: null }).checks);
  assert.equal(failed.pass, false);
  assert.match(failure, /FAIL \(breadcrumb\)/);
  assert.match(failed.problems.join(), /"breadcrumb" does not match at w1440-dpr1-s1: not found exactly once on our page/);
});

test("a frame rectangle comes off only on an exact match, and one that does not match fails the page (A396)", async () => {
  const { PNG } = await import("pngjs");
  const picture = (points) => {
    const png = new PNG({ width: 8, height: 6 });
    for (let at = 0; at < png.data.length; at += 4) png.data.set([10, 20, 30, 255], at);
    for (const [x, y] of points) png.data.set([200, 0, 0, 255], (y * 8 + x) * 4);
    return PNG.sync.write(png);
  };
  const profile = { width: 412, touch: false, dpr: 1, scale: 1 };
  const old = picture([]);
  const now = picture([[2, 1], [3, 1], [2, 2]]);
  const [{ found }] = takeOffFrame(old, now, [frameEntry()], profile).checks;
  assert.equal(found.changed, 3);
  const exact = [frameEntry({ profiles: { "w412-dpr1-s1": framePin(found) } })];
  validateFrameList(exact);

  const same = takeOffFrame(old, old, [], profile);
  const taken = takeOffFrame(old, now, exact, profile);
  assert.deepEqual(taken.checks.map(({ id, removed }) => [id, removed]), [["mark", true]]);
  assert.equal(taken.v138Sha256, taken.kitSha256, "nothing else differs");
  assert.notEqual(taken.v138Sha256, same.v138Sha256, "the place is blank on both sides");

  // A pixel outside stays, and the page's own pin sees only that one, whatever stands in the rectangle.
  const outside = takeOffFrame(old, picture([[2, 1], [3, 1], [2, 2], [7, 5]]), exact, profile);
  assert.equal(outside.checks[0].removed, true);
  assert.notEqual(outside.v138Sha256, outside.kitSha256);
  const { data } = PNG.sync.read(outside.site);
  assert.deepEqual([...data.subarray((5 * 8 + 7) * 4, (5 * 8 + 7) * 4 + 3)], [200, 0, 0]);

  // Another count, another colour or place, a wrong checksum on either side: nothing comes off.
  const pinned = (change) => [frameEntry({ profiles: { "w412-dpr1-s1": framePin({ ...found, ...change }) } })];
  for (const [site, frame] of [
    [picture([[2, 1], [3, 1]]), exact], [picture([[2, 1], [3, 1], [3, 2]]), exact], [old, exact],
    [now, pinned({ changed: 2 })], [now, pinned({ v138Sha256: "c".repeat(64) })], [now, pinned({ kitSha256: "c".repeat(64) })],
    [now, pinned({ rect: [7, 5, 2, 2] })],
  ]) {
    const kept = takeOffFrame(old, site, frame, profile);
    assert.equal(kept.checks[0].removed, false);
    assert.equal(kept.site, site);
  }
  assert.deepEqual(takeOffFrame(old, now, exact, { ...profile, width: 1440 }).checks, [], "a width the entry does not name");

  const routeEntry = (await buildPageMap()).byId.introduction;
  const judged = (frame) => judgePageCaptures({
    routeEntry,
    captures: [{
      state: "page", profile, differences: [], rectDeltas: [], frame,
      facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
      pixels: { changed: 0, maxChannelDelta: 0, v138Size: "8x6", kitSize: "8x6" },
    }],
  });
  const passed = judged(taken.checks);
  assert.equal(passed.pass, true);
  assert.match(formatPageCheckMarkdown({ ok: true, mode: "page", route: "/introduction/", pageCompare: passed }), /Taken off the top bar at w412-dpr1-s1: mark 3 px/);
  // The difference is gone, so the page itself is equal: the entry is stale and fails.
  const stale = judged(takeOffFrame(old, old, exact, profile).checks);
  assert.equal(stale.pass, false);
  assert.equal(stale.status, "FAIL");
  assert.match(formatPageCheckMarkdown({ ok: false, mode: "page", route: "/introduction/", pageCompare: stale }), /\| page \| w412-dpr1-s1 \|.*\| FAIL \(top bar\) \|/);
  assert.match(stale.problems.join(), /"mark" does not match at w412-dpr1-s1 \[2, 1, 2, 2\]: found 0 changed px/);
});

test("the mark may have exactly two forms of ours, each with the one count (A424)", async () => {
  const { PNG } = await import("pngjs");
  const picture = (points, red = 200) => {
    const png = new PNG({ width: 8, height: 6 });
    for (let at = 0; at < png.data.length; at += 4) png.data.set([10, 20, 30, 255], at);
    for (const [x, y] of points) png.data.set([red, 0, 0, 255], (y * 8 + x) * 4);
    return PNG.sync.write(png);
  };
  const profile = { width: 412, touch: false, dpr: 1, scale: 1 };
  const old = picture([]);
  const spots = [[2, 1], [3, 1], [2, 2]];
  const [first, second, third] = [200, 199, 198].map((red) => picture(spots, red));
  const [one, two] = [first, second].map((site) => takeOffFrame(old, site, [frameEntry()], profile).checks[0].found);
  const listed = (pin = {}, entry = {}) => [frameEntry({ profiles: { "w412-dpr1-s1": framePin({ ...one, kitSha256: [one.kitSha256, two.kitSha256], ...pin }) }, ...entry })];
  validateFrameList(listed());
  const removed = (site, frame) => takeOffFrame(old, site, frame, profile).checks[0].removed;
  assert.deepEqual([first, second].map((site) => removed(site, listed())), [true, true]);
  assert.equal(removed(third, listed()), false, "a third form fails");
  assert.deepEqual([first, second].map((site) => removed(site, listed({ changed: 2 }))), [false, false], "another count fails");
  assert.equal(removed(second, listed({ v138Sha256: "c".repeat(64) })), false, "another v1.38 picture fails");

  const [a, b, c] = ["a", "b", "c"].map((digit) => digit.repeat(64));
  for (const [list, message] of [
    [listed({ kitSha256: [a] }), /exactly two different/], [listed({ kitSha256: [a, b, c] }), /exactly two different/],
    [listed({ kitSha256: [a, a] }), /exactly two different/], [listed({ kitSha256: [a, "b"] }), /64-hex/],
    [listed({ v138Sha256: [a, b] }), /64-hex/], [listed({}, { removalTrigger: 848 }), /needs removalTrigger "permanent"/],
  ]) assert.throws(() => validateFrameList(list, { file: "f.json" }), message);

  const committed = await readJson("tests/page-allow/_frame.json");
  const twoForms = committed.flatMap(({ id, profiles }) => Object.entries(profiles).filter(([, pin]) => Array.isArray(pin.kitSha256)).map(([name]) => `${id} ${name}`));
  assert.deepEqual(twoForms, ["j3w1-mark w1440-dpr1-s1", "j3w1-mark w1280-dpr1-s1", "j3w1-mark w1024-dpr1-s1"]);
});
