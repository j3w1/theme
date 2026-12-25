// The opt-in first-line hover point for a link that wraps (#593, Analyst A213). The real pointer is checked in
// packages/ui/tests/browser/parity-hover-point.spec.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { Refusal, validateComponent } from "../scripts/tooling/parity-lib.mjs";

const description = state => ({
  id: "j3field", route: "/components/j3field/", v138: { hash: "j3field" },
  kit: { fixture: "/tests/browser/parity.ts", component: "J3Field", props: { id: "parity-field" } },
  parts: { root: ":scope" },
  states: { prose: { inventory: "Hover", drive: "hover", v138: "#a", kit: "#parity-field", ...state } },
  allow: [],
});
const load = state => validateComponent(description(state), "j3field");

test("a state driven by the mouse on either side may point at the first line", () => {
  for (const drive of ["hover", "pressed", { v138: "rest", kit: "hover" }]) {
    assert.doesNotThrow(() => load({ drive, hoverPoint: "first-line" }));
  }
  assert.doesNotThrow(() => load({}));
});

test("any other hover point is refused", () => {
  for (const hoverPoint of ["center", "last-line", "", true, null, undefined, { line: 1 }]) {
    assert.throws(() => load({ hoverPoint }), error => error instanceof Refusal && /state prose hoverPoint must be "first-line"/.test(error.message));
  }
});

test("a hover point on a state no mouse drives is refused", () => {
  for (const drive of ["rest", "focus", { v138: "rest", kit: "focus" }]) {
    assert.throws(() => load({ drive, hoverPoint: "first-line" }), /state prose hoverPoint needs a hover or pressed drive/);
  }
});
