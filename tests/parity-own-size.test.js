// Parity states with their own size: one capture at 412 or 384 px, whatever the run's matrix (#579, Analyst A267).
import assert from "node:assert/strict";
import test from "node:test";
import { judge, loadComponent, matrixName, planCapture, plannedCaptures, profileName, Refusal, snapshotPlainData, validateComponent } from "../scripts/tooling/parity-lib.mjs";

const FULL = { widths: [1440, 1280, 1024, 412], dprs: [1, 1.25, 1.5, 2], scales: [0.8, 1, 1.15, 1.3, 2], touch: true };
const at = { width: 384, ruling: "A267" };
const description = own => ({
  id: "j3field", route: "/components/j3field/", v138: { hash: "j3field" },
  kit: { fixture: "/tests/browser/parity.ts", component: "J3Field", props: { id: "parity-field" } },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Rest", drive: "rest", v138: "#a", kit: "#parity-field" },
    small: { inventory: "Small", drive: "rest", v138: "#b", kit: "#parity-field", ...own },
  },
  allow: [],
});

test("a state with its own size is captured once; the others keep the whole matrix (A267)", () => {
  const spec = description({ at });
  validateComponent(spec, spec.id);
  const planned = plannedCaptures(spec, ["rest", "small"], FULL);
  assert.equal(planned.filter(([name]) => name === "rest").length, 100);
  assert.deepEqual(planned.filter(([name]) => name === "small").map(([, profile]) => profile), [{ width: 384, touch: false, dpr: 1, scale: 1 }]);
  assert.match(matrixName(FULL, ["rest", "small"], ["rest", "small"], spec.states), /; own size: small w384-dpr1-s1$/);
  assert.match(matrixName(FULL, ["small"], ["rest", "small"], spec.states), /^own size: small w384-dpr1-s1; narrow run/);
});

test("without an own size the capture order is unchanged: every state of a profile before the next profile", () => {
  const planned = plannedCaptures(description({}), ["rest", "small"], { ...FULL, widths: [1440, 1024], dprs: [1], scales: [1], touch: false });
  assert.deepEqual(planned.map(([name, profile]) => `${name} ${profileName(profile)}`),
    ["rest w1440-dpr1-s1", "small w1440-dpr1-s1", "rest w1024-dpr1-s1", "small w1024-dpr1-s1"]);
});

test("an own size is refused without a listed width and an A-number, or beside a pointer limit", () => {
  for (const own of [
    { at: 384 }, { at: { ...at, width: 390 } }, { at: { width: 384 } }, { at: { width: 384, ruling: "agreed" } },
    { at: { ...at, dpr: 2 } }, { at, pointer: { only: "fine", ruling: "A191" } },
  ]) assert.throws(() => validateComponent(description(own), "j3field"), Refusal, JSON.stringify(own));
});

test("a state with its own size that compares nothing fails, also beside states that do", () => {
  const spec = description({ at });
  const run = compare => {
    const captures = plannedCaptures(spec, ["rest", "small"], { ...FULL, widths: [1440], dprs: [1], scales: [1], touch: false })
      .map(([name, profile]) => planCapture(spec, name, profile));
    assert.equal(captures.length, 2);
    for (const c of captures) compare(c);
    return judge(captures, [], ["rest", "small"], { spec });
  };
  const same = c => Object.assign(c, {
    pixels: { changed: 0, maxChannelDelta: 0, v138Size: "9x9", kitSize: "9x9", v138Sha256: "a".repeat(64), kitSha256: "a".repeat(64) },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 }, rectDeltas: [],
  });
  const problem = "State small (its own size, A267) compared nothing";
  assert.ok(!run(same).problems.includes(problem));
  assert.ok(run(c => c.state === "small" ? Object.assign(c, { error: "x" }) : same(c)).problems.includes(problem));
});

test("the gallery app bar is compared at 412 px as more and at 384 px as dense, with nothing allowed (A267, A274)", async () => {
  const spec = snapshotPlainData(await loadComponent("j3appbar-gallery"), "j3appbar-gallery");
  const planned = plannedCaptures(spec, Object.keys(spec.states), FULL);
  assert.deepEqual(planned.map(([name, profile]) => [name, profileName(profile), spec.states[name].parts.fit]), [
    ["more", "w412-dpr1-s1", ':is(.j3-bar, .j3-app-bar-row)[data-fit="more"]'],
    ["dense", "w384-dpr1-s1", ':is(.j3-bar, .j3-app-bar-row)[data-fit="dense"]'],
  ]);
  assert.deepEqual(spec.allow, []);
});
