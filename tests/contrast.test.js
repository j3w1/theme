import assert from "node:assert/strict";
import test from "node:test";
import { composite, contrastHex, evaluatePair, luminance, ratio, round2 } from "../scripts/lib/contrast.mjs";
import { readJson, readText } from "../scripts/lib/fs.mjs";
import { hexToColor } from "../scripts/lib/tokens.mjs";
import { loadDeclaredPairs, validateContrast, validateTokens } from "../scripts/lib/validators.mjs";
import { assertInventory, legacyPairs, readInventoryManifest } from "./helpers/inventory.mjs";

const c = (hex, alpha) => hexToColor(hex, alpha);

// The only v5 pairs that may fail with a waiver, each named exactly: the
// expanded scrollbar thumb (D-052), the lit keycap's 2px bottom edge, a
// decorative structural line (D-053), the skeleton base, a decorative loading
// placeholder whose state aria-busy carries (D-057), the title line, a
// decorative structural line whose title text carries the meaning (D-058), and
// the time underline, a decorative tooltip cue whose text, tooltip and datetime
// attribute carry the time (D-059). Each is a ui pair on the canvas whose
// waiver names its decision, at no worse than its recorded ratio.
const V5_WAIVED_PAIRS = [
  { fg: "color.v5.thumb-expanded", bg: "color.v5.canvas", kind: "ui", decision: "D-052", minRatio: 2.7 },
  { fg: "color.v5.key-lit-edge", bg: "color.v5.canvas", kind: "ui", decision: "D-053", minRatio: 2.1 },
  { fg: "color.v5.skeleton", bg: "color.v5.canvas", kind: "ui", decision: "D-057", minRatio: 1.05 },
  { fg: "color.v5.title-line", bg: "color.v5.canvas", kind: "ui", decision: "D-058", minRatio: 1.9 },
  { fg: "color.v5.time-rule", bg: "color.v5.canvas", kind: "ui", decision: "D-059", minRatio: 2.6 },
];

function isV5WaivedPair(pair) {
  return V5_WAIVED_PAIRS.some(
    (entry) =>
      pair.fg === entry.fg &&
      pair.bg === entry.bg &&
      pair.kind === entry.kind &&
      typeof pair.waiver === "string" &&
      pair.waiver.includes(entry.decision) &&
      pair.ratio >= entry.minRatio,
  );
}

function assertV5Pairs(pairs) {
  for (const pair of pairs) {
    if (isV5WaivedPair(pair)) continue;
    assert.equal(pair.pass, true, `v5 contrast pair must pass: ${pair.label} (${pair.ratio} < ${pair.min})`);
    assert.equal(pair.waiver, null, `v5 contrast pair must not rely on a waiver: ${pair.label}`);
  }
}

test("the engine reproduces known ratios and decides on the unrounded value", () => {
  assert.equal(round2(ratio(c("#000000"), c("#ffffff"))), 21);
  assert.equal(evaluatePair({ fg: c("#777777"), bg: c("#ffffff") }).pass, false, "#777777 on white is 4.48:1 and fails");
  assert.equal(evaluatePair({ fg: c("#767676"), bg: c("#ffffff") }).pass, true, "#767676 on white is 4.54:1 and passes");
  const site = [
    ["#bd787d", "#0c0909", 5.81],
    ["#a3676b", "#0c0909", 4.45],
    ["#7d1310", "#0c0909", 1.86],
    ["#e99499", "#0c0909", 8.65],
    ["#f4eeee", "#911410", 7.92],
    ["#f9faf9", "#dc282e", 4.58],
    ["#ad7175", "#0c0909", 5.1],
    ["#8a5559", "#0c0909", 3.33],
    ["#c9973f", "#0c0909", 7.54],
    ["#86a46f", "#0c0909", 7.13],
    ["#7e9ebb", "#0c0909", 7.08],
    ["#e53935", "#911410", 2.15],
  ];
  for (const [fg, bg, expected] of site) assert.equal(round2(ratio(c(fg), c(bg))), expected, `${fg} on ${bg}`);
});

test("translucent colours are composited over the surface before measuring", () => {
  const over = composite(c("#000000", 0.65), c("#ffffff"));
  assert.equal(over.hex, "#595959");
  const pair = evaluatePair({ fg: c("#ffffff"), bg: c("#000000", 0.65), surface: c("#ffffff") });
  assert.equal(pair.bg, "#595959");
});

test("every declared pair passes or carries a waiver, and waivers are decorative only", async () => {
  const tokens = await validateTokens();
  const pairs = await validateContrast(tokens);
  assert.ok(pairs.length >= 50);
  for (const pair of pairs) {
    if (!pair.pass) {
      assert.ok(pair.waiver, `${pair.label} fails without a waiver`);
      assert.equal(pair.kind, "ui", "only decorative graphics may be waived");
    }
  }
  const declared = await loadDeclaredPairs(tokens);
  assert.equal(declared.length, pairs.length);
});

test("D-046 the scrollbar thumb passes on its track; only its hover is waived, under D-052", async () => {
  // The 5.0 track is transparent, so the thumb is measured on the canvas.
  const pairs = await loadDeclaredPairs(await validateTokens());
  const onTrack = (role) => pairs.find((pair) => pair.fgPath === `color.v5.${role}` && pair.bgPath === "color.v5.canvas");
  const thumb = onTrack("thumb-indicator");
  assert.ok(thumb && thumb.pass && thumb.waiver === null, "scrollbar thumb on track passes without a waiver");
  const hover = onTrack("thumb-expanded");
  assert.ok(hover && /D-052/.test(hover.waiver ?? ""), "scrollbar thumb hover on track is below the floor only under the D-052 waiver");
});

test("waiver reasons carry no computed ratios that can become stale", async () => {
  const waived = (await loadDeclaredPairs(await validateTokens())).filter((pair) => pair.waiver);
  assert.ok(waived.length > 0);
  for (const pair of waived) assert.doesNotMatch(pair.waiver, /\d+\.\d+:1/, `${pair.label}: computed measurements belong in the report`);
});

test("exports/contrast.json passes every non-waived pair and satisfies Theme 5.0 contrast floors", async () => {
  const report = await readJson("exports/contrast.json");
  const resolved = (await readJson("exports/tokens.resolved.json")).profiles.default.tokens;
  assert.ok(Array.isArray(report.pairs));
  const legacy = legacyPairs(report.pairs);
  assertInventory("pairs", legacy.length, await readInventoryManifest());

  for (const pair of report.pairs) {
    if (!pair.pass) {
      assert.ok(pair.waiver, `${pair.label} fails in exports/contrast.json without a waiver`);
      if (pair.source === "spec/contrast.json") {
        assert.equal(pair.kind, "ui", `only decorative ui pairs may be waived in spec/contrast.json (${pair.label})`);
      }
    }
  }

  // Theme 5.0 body text >= 7:1 on all five surfaces and status tints, all other v5 pairs pass.
  const v5Pairs = report.pairs.filter((p) => p.fg.startsWith("color.v5."));
  assert.ok(v5Pairs.length >= 241, `expected >= 241 Theme 5.0 pairs in exports/contrast.json, got ${v5Pairs.length}`);
  assertV5Pairs(v5Pairs);
  assert.deepEqual(
    v5Pairs.filter(isV5WaivedPair).map((pair) => pair.fg),
    V5_WAIVED_PAIRS.map((entry) => entry.fg),
    "exactly five waived v5 pairs: color.v5.thumb-expanded (D-052), color.v5.key-lit-edge (D-053), color.v5.skeleton (D-057), color.v5.title-line (D-058) and color.v5.time-rule (D-059) on color.v5.canvas",
  );

  // Theme 5.0 status tones keep equal perceptual lightness (L* range <= 2.3).
  const statusKeys = ["status-info", "status-warn", "status-ok", "status-danger", "status-quiet", "status-violet"];
  const lightness = statusKeys.map((k) => {
    const y = luminance(resolved[`color.v5.${k}`].value);
    return 116 * Math.cbrt(y) - 16;
  });
  assert.ok(
    Math.max(...lightness) - Math.min(...lightness) <= 2.3,
    `status L* spread too wide: ${Math.min(...lightness).toFixed(2)}..${Math.max(...lightness).toFixed(2)}`,
  );

  // Known-bad pair must be detected below 4.5:1.
  const badRatio = contrastHex(resolved["color.v5.hint"].css, resolved["color.v5.selection"].css);
  assert.ok(badRatio < 4.5, `known-bad v5 hint on selection must measure < 4.5:1 (got ${badRatio.toFixed(2)})`);
});

test("the D-052 v5 waiver covers only the expanded thumb on the canvas", () => {
  const thumb = {
    label: "v5 thumb expanded on canvas (D-052)",
    fg: "color.v5.thumb-expanded",
    bg: "color.v5.canvas",
    kind: "ui",
    ratio: 2.71,
    min: 3,
    pass: false,
    waiver: "supplementary pointer cue (D-047 waiver extended by D-052)",
  };
  assert.doesNotThrow(() => assertV5Pairs([thumb]));
  const rejected = [
    { ...thumb, fg: "color.v5.thumb-indicator", label: "other foreground with a waiver" },
    { ...thumb, fg: "color.v5.hint", label: "another v5 role with a waiver" },
    { ...thumb, bg: "color.v5.raised", label: "thumb-expanded on another surface" },
    { ...thumb, kind: "text", label: "thumb-expanded as text" },
    { ...thumb, waiver: "supplementary pointer cue (D-047)", label: "waiver without D-052" },
    { ...thumb, waiver: null, label: "no waiver" },
    { ...thumb, ratio: 2.69, label: "worse than 2.7:1" },
  ];
  for (const pair of rejected) {
    assert.throws(() => assertV5Pairs([pair]), assert.AssertionError, pair.label);
  }
});

test("the D-053 v5 waiver covers only the lit keycap edge on the canvas", () => {
  const edge = {
    label: "v5 lit key edge on canvas (decorative; D-053)",
    fg: "color.v5.key-lit-edge",
    bg: "color.v5.canvas",
    kind: "ui",
    ratio: 2.13,
    min: 3,
    pass: false,
    waiver: "2px decorative structural bottom edge of the lit keycap (D-053)",
  };
  assert.doesNotThrow(() => assertV5Pairs([edge]));
  const rejected = [
    { ...edge, fg: "color.v5.key-legend-pressed", label: "other foreground with a waiver" },
    { ...edge, fg: "color.v5.hint", label: "another v5 role with a waiver" },
    { ...edge, bg: "color.v5.raised", label: "key-lit-edge on another surface" },
    { ...edge, kind: "text", label: "key-lit-edge as text" },
    { ...edge, waiver: "2px decorative structural bottom edge (D-052)", label: "waiver naming another decision" },
    { ...edge, waiver: null, label: "no waiver" },
    { ...edge, ratio: 2.09, label: "worse than 2.1:1" },
    { ...edge, fg: "color.v5.thumb-expanded", label: "thumb-expanded with the D-053 waiver at 2.13:1" },
  ];
  for (const pair of rejected) {
    assert.throws(() => assertV5Pairs([pair]), assert.AssertionError, pair.label);
  }
});

test("the D-057 v5 waiver covers only the skeleton base on the canvas", () => {
  const skeleton = {
    label: "v5 skeleton on canvas (decorative; D-057)",
    fg: "color.v5.skeleton",
    bg: "color.v5.canvas",
    kind: "ui",
    ratio: 1.09,
    min: 3,
    pass: false,
    waiver: "color.v5.skeleton is a decorative loading placeholder; aria-busy carries the state (D-057)",
  };
  assert.doesNotThrow(() => assertV5Pairs([skeleton]));
  const rejected = [
    { ...skeleton, fg: "color.v5.track", label: "the sweep peak with the D-057 waiver" },
    { ...skeleton, fg: "color.v5.hint", label: "another v5 role with the D-057 waiver" },
    { ...skeleton, fg: "color.v5.thumb-expanded", ratio: 2.71, label: "thumb-expanded with the D-057 waiver at 2.71:1" },
    { ...skeleton, fg: "color.v5.key-lit-edge", ratio: 2.13, label: "key-lit-edge with the D-057 waiver at 2.13:1" },
    { ...skeleton, bg: "color.v5.raised", label: "skeleton on another surface" },
    { ...skeleton, kind: "text", label: "skeleton as text" },
    { ...skeleton, waiver: "decorative loading placeholder (D-052)", label: "skeleton with the D-052 waiver" },
    { ...skeleton, waiver: "decorative loading placeholder (D-053)", ratio: 2.13, label: "skeleton with the D-053 waiver at 2.13:1" },
    { ...skeleton, waiver: "decorative loading placeholder (D-052)", ratio: 2.71, label: "skeleton with the D-052 waiver at 2.71:1" },
    { ...skeleton, waiver: null, label: "no waiver" },
    { ...skeleton, ratio: 1.04, label: "worse than 1.05:1" },
  ];
  for (const pair of rejected) {
    assert.throws(() => assertV5Pairs([pair]), assert.AssertionError, pair.label);
  }
});

test("the D-058 v5 waiver covers only the title line on the canvas", () => {
  const line = {
    label: "v5 title line on canvas (decorative; D-058)",
    fg: "color.v5.title-line",
    bg: "color.v5.canvas",
    kind: "ui",
    ratio: 1.97,
    min: 3,
    pass: false,
    waiver: "color.v5.title-line is a decorative structural line; the title text carries the meaning (D-058)",
  };
  assert.doesNotThrow(() => assertV5Pairs([line]));
  const rejected = [
    { ...line, fg: "color.v5.primary", label: "the primary fill, same hex, with the D-058 waiver" },
    { ...line, fg: "color.v5.hint", label: "another v5 role with the D-058 waiver" },
    { ...line, fg: "color.v5.thumb-expanded", ratio: 2.71, label: "thumb-expanded with the D-058 waiver at 2.71:1" },
    { ...line, fg: "color.v5.key-lit-edge", ratio: 2.13, label: "key-lit-edge with the D-058 waiver at 2.13:1" },
    { ...line, fg: "color.v5.skeleton", ratio: 1.97, label: "skeleton with the D-058 waiver at 1.97:1" },
    { ...line, bg: "color.v5.raised", label: "title line on another surface" },
    { ...line, kind: "text", label: "title line as text" },
    { ...line, waiver: "decorative structural line (D-052)", ratio: 2.71, label: "title line with the D-052 waiver at 2.71:1" },
    { ...line, waiver: "decorative structural line (D-053)", ratio: 2.13, label: "title line with the D-053 waiver at 2.13:1" },
    { ...line, waiver: "decorative structural line (D-057)", label: "title line with the D-057 waiver at 1.97:1" },
    { ...line, waiver: null, label: "no waiver" },
    { ...line, ratio: 1.89, label: "worse than 1.9:1" },
  ];
  for (const pair of rejected) {
    assert.throws(() => assertV5Pairs([pair]), assert.AssertionError, pair.label);
  }
});

test("the D-059 v5 waiver covers only the time underline on the canvas", () => {
  const rule = {
    label: "v5 time underline on canvas (decorative; D-059)",
    fg: "color.v5.time-rule",
    bg: "color.v5.canvas",
    kind: "ui",
    ratio: 2.71,
    min: 3,
    pass: false,
    waiver: "color.v5.time-rule is a decorative tooltip cue; the text, the tooltip and the datetime attribute carry the time (D-059)",
  };
  assert.doesNotThrow(() => assertV5Pairs([rule]));
  const rejected = [
    { ...rule, fg: "color.v5.thumb-expanded", label: "thumb-expanded, same hex, with the D-059 waiver" },
    { ...rule, fg: "color.v5.hint", label: "another v5 role with the D-059 waiver" },
    { ...rule, fg: "color.v5.key-lit-edge", ratio: 2.13, label: "key-lit-edge with the D-059 waiver at 2.13:1" },
    { ...rule, fg: "color.v5.skeleton", ratio: 1.09, label: "skeleton with the D-059 waiver at 1.09:1" },
    { ...rule, fg: "color.v5.title-line", ratio: 1.97, label: "title line with the D-059 waiver at 1.97:1" },
    { ...rule, bg: "color.v5.raised", label: "time underline on another surface" },
    { ...rule, kind: "text", label: "time underline as text" },
    { ...rule, waiver: "decorative tooltip cue (D-052)", label: "time underline with the D-052 waiver at 2.71:1" },
    { ...rule, waiver: "decorative tooltip cue (D-053)", label: "time underline with the D-053 waiver at 2.71:1" },
    { ...rule, waiver: "decorative tooltip cue (D-057)", label: "time underline with the D-057 waiver at 2.71:1" },
    { ...rule, waiver: "decorative tooltip cue (D-058)", label: "time underline with the D-058 waiver at 2.71:1" },
    { ...rule, waiver: null, label: "no waiver" },
    { ...rule, ratio: 2.59, label: "worse than 2.6:1" },
  ];
  for (const pair of rejected) {
    assert.throws(() => assertV5Pairs([pair]), assert.AssertionError, pair.label);
  }
});

test("every code colour J3Code keeps in a selection reaches 4.5:1 on both selection fills", async () => {
  const { tokens } = (await readJson("exports/tokens.resolved.json")).profiles.default;
  const css = await readText("packages/ui/src/styles/components/j3code.css");
  const bound = [...css.matchAll(/--j3-code-(foreground|token-[a-z-]+): var\(--color-v5-([a-z0-9-]+)\);/g)].map(([, name, role]) => [name, `color.v5.${role}`]);
  assert.ok(bound.length >= 18, `${bound.length} bound colours`);
  assert.equal(bound.length, [...css.matchAll(/--j3-code-(?:foreground|token-[a-z-]+):/g)].length, "every code colour is bound to a v5 role");
  const turned = new Set([...css.matchAll(/\[style\*="--j3-code-(token-[a-z-]+)"\]/g)].map(([, name]) => name));
  assert.deepEqual([...turned].sort(), ["token-bracket", "token-comment"]);
  for (const [name] of bound) {
    if (!turned.has(name)) assert.ok(css.includes(`span[style*="--j3-code-${name})"]::selection { color: var(--j3-code-${name}); }`), `${name} names its selected colour`);
  }
  bound.push(["plain text", "color.v5.terminal-text"]);
  for (const fill of ["color.v5.selection", "color.v5.selection-inactive"]) {
    for (const [name, role] of bound) {
      const kept = turned.has(name) ? "color.v5.heading" : role;
      const value = contrastHex(tokens[kept].css, tokens[fill].css);
      assert.ok(value >= 4.5, `${name} (${kept}) on ${fill}: ${value.toFixed(2)}`);
    }
  }
});
