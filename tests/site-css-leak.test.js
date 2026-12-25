import assert from "node:assert/strict";
import test from "node:test";
import {
  compareComputedStyles,
  evaluateComponentLeak,
  isLeakGateEligible,
  MEASURED_STYLE_PROPERTIES,
  parseCssColorToSrgb,
  summarizeCssLeakRun,
  valuesEqual,
} from "../site/lib/css-leak.mjs";

const baseStyle = (overrides = {}) => ({
  ...Object.fromEntries(MEASURED_STYLE_PROPERTIES.map((p) => [p, "0px"])),
  "border-top-style": "solid",
  "border-top-width": "1px",
  "border-top-color": "rgb(116, 27, 24)",
  "border-right-style": "none",
  "border-right-width": "0px",
  "border-right-color": "rgb(233, 148, 153)",
  "border-bottom-style": "none",
  "border-bottom-width": "0px",
  "border-bottom-color": "rgb(233, 148, 153)",
  "border-left-style": "none",
  "border-left-width": "0px",
  "border-left-color": "rgb(233, 148, 153)",
  "outline-style": "none",
  "outline-width": "0px",
  "outline-color": "rgb(233, 148, 153)",
  "outline-offset": "0px",
  "font-family": '"Hack Nerd Font", monospace',
  "font-size": "13px",
  "font-weight": "400",
  "font-style": "normal",
  "line-height": "18px",
  color: "rgb(233, 148, 153)",
  "background-color": "rgb(0, 0, 0)",
  "background-image": "none",
  "box-shadow": "none",
  opacity: "1",
  ...overrides,
});

test("compareComputedStyles passes identical styles and ignores silent outline and border-color sides", () => {
  const standalone = { root: baseStyle() };
  const inPage = {
    root: baseStyle({
      "outline-color": "rgb(255, 255, 255)",
      "outline-offset": "2px",
      "border-right-color": "rgb(10, 20, 30)",
    }),
  };
  assert.deepEqual(compareComputedStyles(standalone, inPage), []);
});

test("compareComputedStyles catches leaked padding, margin, color, font-size, and active border/outline differences", () => {
  const standalone = { root: baseStyle(), "0:span": baseStyle({ color: "rgb(244, 238, 238)" }) };
  const inPage = {
    root: baseStyle({ "padding-top": "12px", "margin-top": "8px", "border-top-color": "rgb(255, 0, 0)" }),
    "0:span": baseStyle({ color: "rgb(255, 255, 255)", "font-size": "16px" }),
  };
  const diffs = compareComputedStyles(standalone, inPage);
  assert.deepEqual(
    diffs.map((d) => `${d.part}.${d.property}`).sort(),
    ["0:span.color", "0:span.font-size", "root.border-top-color", "root.margin-top", "root.padding-top"],
  );
});

test("valuesEqual handles numeric sRGB color formats and box-shadow layers without tolerances", () => {
  assert.deepEqual(parseCssColorToSrgb("rgb(0, 0, 0)"), { r: 0, g: 0, b: 0, a: 1 });
  assert.equal(valuesEqual("color", "rgb(255, 0, 0)", "color(srgb 1 0 0)"), true);
  assert.equal(valuesEqual("color", "rgb(255, 0, 0)", "rgb(254, 0, 0)"), false);
  assert.equal(
    valuesEqual("box-shadow", "rgb(255, 0, 0) 0px 0px 0px 1px inset", "color(srgb 1 0 0) 0 0px 0px 1px inset"),
    true,
  );
  assert.equal(
    valuesEqual("box-shadow", "rgb(255, 0, 0) 0px 0px 0px 1px inset", "rgb(255, 0, 0) 0px 0px 0px 2px inset"),
    false,
  );
});

test("evaluateComponentLeak fails closed on missing J3DocsLayout/<main>/J3Prose context or zero measured parts", () => {
  const goodContext = { inDocsLayout: true, inMain: true, inProse: true };
  assert.equal(isLeakGateEligible(goodContext), true);
  assert.equal(isLeakGateEligible({ inDocsLayout: true, inMain: true, inProse: false }), false);

  const ok = evaluateComponentLeak({
    component: "j3button",
    route: "/theme/components/j3button/",
    standalone: { root: baseStyle() },
    inPage: { root: baseStyle() },
    context: goodContext,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.partsChecked, 1);

  const ineligible = evaluateComponentLeak({
    component: "j3button",
    route: "/theme/components/j3button/",
    standalone: { root: baseStyle() },
    inPage: { root: baseStyle() },
    context: { inDocsLayout: false, inMain: true, inProse: true },
  });
  assert.equal(ineligible.ok, false);
  assert.equal(ineligible.gateEligible, false);

  const empty = evaluateComponentLeak({
    component: "j3button",
    route: "/theme/components/j3button/",
    standalone: {},
    inPage: {},
    context: goodContext,
  });
  assert.equal(empty.ok, false);
  assert.equal(empty.partsChecked, 0);
});

test("summarizeCssLeakRun fails closed on missing, duplicate, unexpected, or leaking components", () => {
  const pass = (component) => ({
    ok: true,
    component,
    route: `/theme/components/${component}/`,
    gateEligible: true,
    partsChecked: 3,
    differences: [],
    reasons: [],
  });

  const clean = summarizeCssLeakRun({
    expectedComponents: ["j3button", "j3card"],
    results: [pass("j3button"), pass("j3card")],
  });
  assert.equal(clean.ok, true);
  assert.equal(clean.passedCount, 2);

  const missing = summarizeCssLeakRun({
    expectedComponents: ["j3button", "j3card"],
    results: [pass("j3button")],
  });
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missingComponents, ["j3card"]);

  const leaked = summarizeCssLeakRun({
    expectedComponents: ["j3button"],
    results: [{ ...pass("j3button"), ok: false, differences: [{ part: "root", property: "color" }], reasons: ["leak"] }],
  });
  assert.equal(leaked.ok, false);
  assert.equal(leaked.failedComponents.length, 1);
});
