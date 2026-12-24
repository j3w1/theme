// Pointer-limited parity states and the touch opener for v1.38's live triggers (#577, Analyst A182 and A191).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import * as parityLib from "../scripts/tooling/parity-lib.mjs";
import { summarizeCaptures } from "../scripts/ci/hosted-parity.mjs";
import { visualClock } from "../scripts/ci/visual.mjs";
const { judge, loadPreviousSummary, profileName, profiles, Refusal, summarizeRasterOnly, summaryMarkdown, validateComponent } = parityLib;

const TOUCH = { only: "touch", ruling: "A191" };
const FINE = { only: "fine", ruling: "A191" };
const FULL = { widths: [1440, 1280, 1024, 412], dprs: [1, 1.25, 1.5, 2], scales: [0.8, 1, 1.15, 1.3, 2], touch: true };
const NARROW = { widths: [1440, 412], dprs: [1], scales: [1], touch: true };
const FINE_ONLY = { ...NARROW, touch: false };

/** A valid description whose state "tap" may carry a pointer limit; "rest" never does. */
const description = (pointer, allow = []) => ({
  id: "j3field", route: "/components/j3field/", v138: { hash: "j3field" },
  kit: { fixture: "/tests/browser/parity.ts", component: "J3Field", props: { id: "parity-field" } },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Rest", drive: "rest", v138: "#a", kit: "#parity-field" },
    tap: { inventory: "Tap", drive: "rest", v138: "#b", kit: "#parity-field", ...(pointer === undefined ? {} : { pointer }) },
  },
  allow,
});

const sha = letter => letter.repeat(64);
/** What a clean comparison adds to the capture the tool planned. */
const compared = (capture, changed = 0) => Object.assign(capture, {
  pixels: { changed, maxChannelDelta: changed ? 9 : 0, v138Size: "100x100", kitSize: "100x100", v138Sha256: sha("a"), kitSha256: sha(changed ? "b" : "a") },
  facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: changed ? 9 : 0 },
  rectDeltas: [],
});

/** The tool's run without a browser: it plans every capture, "compares" the ones to take, then judges and summarises. */
function run(spec, options, { states = Object.keys(spec.states), compare = c => compared(c) } = {}) {
  validateComponent(spec, spec.id);
  const captures = [];
  const taken = [];
  for (const profile of profiles(options)) {
    for (const name of states) {
      const capture = parityLib.planCapture(spec, name, profile);
      captures.push(capture);
      if (capture.status) continue;
      taken.push(`${name} ${profileName(profile)}`);
      compare(capture);
    }
  }
  const verdict = judge(captures, spec.allow, states, { spec, profiles: profiles(options) });
  const md = summaryMarkdown({ component: spec, options, states, captures, verdict, browser: "160.0" });
  return { captures, taken, verdict, md };
}

const pixelPin = { v138Size: "100x100", kitSize: "100x100", v138Sha256: sha("a"), kitSha256: sha("b") };

test("a touch-only state is captured on the 20 touch profiles, and the 80 others are listed as not applicable (A191)", () => {
  const { captures, taken, verdict, md } = run(description(TOUCH), FULL, { states: ["tap"] });
  assert.equal(taken.length, 20);
  assert.ok(taken.every(name => name.startsWith("tap w412-touch-")));
  assert.equal(verdict.pass, true, verdict.problems.join("; "));
  const skipped = captures.filter(c => c.notApplicable);
  assert.equal(skipped.length, 80);
  for (const c of skipped) {
    assert.equal(c.pass, false);
    assert.equal(c.rasterOnly, false);
    assert.equal(c.notComparable, undefined);
    assert.equal(c.status, "not applicable");
    assert.deepEqual(c.notApplicable, TOUCH);
  }
  assert.match(md, /Result: \*\*PASS\*\*, 20 compared, 80 not applicable, 20 of 20 captures pass\./);
  const section = md.slice(md.indexOf("## Not applicable (A191)"));
  for (const c of skipped) assert.ok(section.includes(`| tap | ${profileName(c.profile)} | touch | A191 |`));
  assert.doesNotMatch(section, /w412-touch/);
  assert.doesNotMatch(md, /not comparable/i);
  const summary = parityLib.summarizeNotApplicable(captures);
  assert.equal(summary.compared, 20);
  assert.equal(summary.count, 80);
  assert.deepEqual(summary.captures[0], { state: "tap", profile: "w1440-dpr1-s0.8", only: "touch", ruling: "A191" });
});

test("a fine-only state is captured on the 80 mouse profiles only; an unlimited state beside it runs everywhere", () => {
  const alone = run(description(FINE), FULL, { states: ["tap"] });
  assert.equal(alone.taken.length, 80);
  assert.ok(alone.taken.every(name => !name.includes("-touch-")));
  assert.match(alone.md, /80 compared, 20 not applicable/);
  const both = run(description(FINE), FULL);
  assert.equal(both.taken.filter(name => name.startsWith("rest ")).length, 100);
  assert.equal(both.verdict.pass, true);
  assert.match(both.md, /180 compared, 20 not applicable, 180 of 180 captures pass/);
});

test("the loader refuses an unknown pointer value or key, and a limit without an Analyst ruling", () => {
  for (const good of [TOUCH, FINE, { only: "fine", ruling: "Analyst A191 with A182.1" }]) {
    assert.doesNotThrow(() => validateComponent(description(good), "j3field"));
  }
  let reads = 0;
  for (const [label, bad] of [
    ["no ruling", { only: "touch" }],
    ["empty ruling", { only: "touch", ruling: " " }],
    ["ruling without an A-number", { only: "touch", ruling: "D-082" }],
    ["ruling that is not text", { only: "touch", ruling: 191 }],
    ["unknown value", { only: "mouse", ruling: "A191" }],
    ["list value", { only: ["touch"], ruling: "A191" }],
    ["no value", { ruling: "A191" }],
    ["unknown key", { ...TOUCH, reason: "x" }],
    ["text", "touch"],
    ["null", null],
    ["list", ["touch"]],
    ["getter", Object.defineProperty({ ruling: "A191" }, "only", { enumerable: true, get() { reads++; return "touch"; } })],
  ]) {
    assert.throws(() => validateComponent(description(bad), "j3field"), error => error instanceof Refusal && /state tap pointer/.test(error.message), label);
  }
  // Present but undefined is still a declaration.
  const present = description();
  present.states.tap.pointer = undefined;
  assert.throws(() => validateComponent(present, "j3field"), /state tap pointer/);
  assert.equal(reads, 0);
});

test("an allow entry or pin that can only match profiles that do not apply fails as stale", () => {
  const stale = /^Stale allow-list entry: /;
  const base = { id: "e", ruling: "Analyst A191: x", removalTrigger: "permanent", cause: "x" };
  const value = { ...base, part: "root", property: "color", v138: "a", kit: "b" };
  for (const [label, entry] of [
    ["value", { ...value, state: "tap", touch: false }],
    ["value by width", { ...value, state: "tap", width: 1440 }],
    ["pin", { ...base, state: "tap", pixels: { "w1440-dpr1-s1": pixelPin } }],
    ["pin at 412 with a mouse", { ...base, state: "tap", pixels: { "w412-dpr1-s1": pixelPin } }],
    ["rect delta", { ...base, state: "tap", touch: false, part: "root", property: "x", rectDelta: 1 }],
    ["shift", { ...base, state: "tap", touch: false, shift: { dx: 1, dy: 0 } }],
    ["named", { ...base, kind: "named", scope: { states: ["tap"], touch: [false] } }],
    ["not comparable", { ...base, kind: "not-comparable", reason: "not comparable: x", scope: { states: ["tap"], touch: [false] } }],
  ]) {
    for (const options of [FULL, NARROW, FINE_ONLY]) {
      const { verdict } = run(description(TOUCH, [entry]), options);
      assert.equal(verdict.pass, false, label);
      assert.equal(verdict.problems.length, 1, `${label}: ${verdict.problems.join("; ")}`);
      assert.match(verdict.problems[0], stale, label);
      assert.equal(verdict.stale.length, 1, label);
    }
    // Like every other entry, it is not exercised by a run without its state.
    assert.equal(run(description(TOUCH, [entry]), NARROW, { states: ["rest"] }).verdict.pass, true, label);
  }
  // One bad pin among good ones is named by its own profile.
  const pins = { ...base, state: "tap", pixels: { "w412-touch-dpr1-s1": pixelPin, "w1440-dpr1-s1": pixelPin } };
  const mixed = run(description(TOUCH, [pins]), NARROW, { compare: c => compared(c, c.state === "tap" ? 50 : 0) });
  assert.deepEqual(mixed.captures.filter(c => c.state === "tap" && !c.notApplicable).map(c => c.pass), [true]);
  assert.equal(mixed.verdict.problems.length, 1);
  assert.match(mixed.verdict.problems[0], /w1440-dpr1-s1/);
});

test("an entry that also covers applicable profiles stays valid, also where only the others ran", () => {
  const base = { id: "e", ruling: "Analyst A191: x", removalTrigger: "permanent", cause: "x" };
  const difference = { part: "root", property: "color", v138: "rgb(1, 1, 1)", kit: "rgb(2, 2, 2)" };
  const differs = c => {
    compared(c);
    if (c.state === "tap") { c.differences = [difference]; c.facts.valuesEqual = false; }
  };
  for (const entry of [{ ...base, ...difference, state: "tap" }, { ...base, ...difference, state: "tap", width: 412 }]) {
    const full = run(description(TOUCH, [entry]), NARROW, { compare: differs });
    assert.equal(full.verdict.pass, true, full.verdict.problems.join("; "));
    const other = run(description(TOUCH, [entry]), FINE_ONLY, { compare: differs });
    assert.equal(other.verdict.pass, true, other.verdict.problems.join("; "));
  }
  // The exclusion's other state runs with a mouse, so it can match there.
  const both = { ...base, kind: "not-comparable", reason: "not comparable: x", scope: { states: ["rest", "tap"], widths: [1440] } };
  const excluded = run(description(TOUCH, [both]), NARROW);
  assert.equal(excluded.verdict.pass, true, excluded.verdict.problems.join("; "));
  // On a profile that does not apply, "not applicable" wins over the exclusion.
  assert.equal(excluded.captures.find(c => c.state === "tap" && c.profile.width === 1440).status, "not applicable");
  assert.equal(excluded.captures.find(c => c.state === "rest" && c.profile.width === 1440).status, "not comparable: x");
});

test("a limited state that compares nothing fails, unless the caller chose only the other pointer type", () => {
  const problem = /State tap \(touch only, A191\) compared nothing/;
  // Every applicable capture is excluded as not comparable.
  const excluded = { id: "e", ruling: "Analyst A191: x", removalTrigger: "permanent", cause: "x", kind: "not-comparable",
    reason: "not comparable: x", scope: { states: ["tap"], touch: [true] } };
  let result = run(description(TOUCH, [excluded]), NARROW);
  assert.equal(result.verdict.pass, false);
  assert.ok(result.verdict.problems.some(p => problem.test(p)), result.verdict.problems.join("; "));
  // Every applicable capture stops with an error.
  result = run(description(TOUCH), NARROW, { compare: c => c.state === "tap" ? Object.assign(c, { error: "x" }) : compared(c) });
  assert.ok(result.verdict.problems.some(p => problem.test(p)));
  // The applicable profile was selected but its capture is missing.
  const spec = description(TOUCH);
  const captures = profiles(FINE_ONLY).flatMap(profile => ["rest", "tap"].map(name => parityLib.planCapture(spec, name, profile)));
  for (const c of captures) if (!c.status) compared(c);
  const missing = judge(captures, [], ["rest", "tap"], { spec, profiles: profiles(NARROW) });
  assert.ok(missing.problems.some(p => problem.test(p)));
  // The caller selected mouse profiles only: nothing to compare is no failure, and the summary says so.
  result = run(description(TOUCH), FINE_ONLY);
  assert.equal(result.verdict.pass, true, result.verdict.problems.join("; "));
  assert.match(result.md, /Result: \*\*PASS\*\*, 2 compared, 2 not applicable, 2 of 2 captures pass/);
  result = run(description(TOUCH), FINE_ONLY, { states: ["tap"] });
  assert.equal(result.verdict.pass, true, result.verdict.problems.join("; "));
  assert.match(result.md, /0 compared, 2 not applicable, 0 of 0 captures pass/);
});

test("a not applicable capture never stands in for a comparison", () => {
  const spec = description(TOUCH);
  const planned = () => parityLib.planCapture(spec, "tap", { width: 1440, touch: false, dpr: 1, scale: 1 });
  const touch = () => compared(parityLib.planCapture(spec, "tap", { width: 412, touch: true, dpr: 1, scale: 1 }));
  assert.equal(judge([touch(), planned()], [], ["tap"], { spec }).pass, true);
  for (const extra of [{ pass: true }, { rasterOnly: true }, { pixels: { changed: 3 } }, { differences: [{}] }, { facts: {} },
    { notComparable: { reason: "x" } }, { record: { kit: {} } }]) {
    const bad = Object.assign(planned(), extra);
    const direct = summaryMarkdown({ component: spec, options: NARROW, states: ["tap"], captures: [{ ...bad }], verdict: { pass: true, problems: [] } });
    assert.match(direct, /Result: \*\*FAIL\*\*/, JSON.stringify(extra));
    assert.equal(judge([touch(), bad], [], ["tap"], { spec }).pass, false, JSON.stringify(extra));
    assert.equal(bad.status, "FAIL");
    assert.equal(bad.notApplicable, undefined);
  }
  // The claim counts only where the description limits the state and the profile is the other pointer type.
  for (const [states, profile, judgeSpec] of [
    ["rest", { width: 1440, touch: false, dpr: 1, scale: 1 }, spec],
    ["tap", { width: 412, touch: true, dpr: 1, scale: 1 }, spec],
    ["tap", { width: 1440, touch: false, dpr: 1, scale: 1 }, undefined],
  ]) {
    const claim = { state: states, profile, differences: [], pixels: { changed: 0 }, status: "not applicable", notApplicable: { ...TOUCH } };
    assert.equal(judge([touch(), claim], [], ["tap", "rest"], { spec: judgeSpec }).pass, false);
    assert.equal(claim.status, "FAIL");
  }
});

test("v138Open.pointer takes only \"touch\", and stays optional", () => {
  const withOpen = v138Open => {
    const spec = description();
    spec.states.tap.v138Open = v138Open;
    return spec;
  };
  const open = { trigger: "#a button", selector: ".fly", whenHidden: false };
  for (const good of [open, { trigger: "#a button" }, { ...open, pointer: "touch" }]) {
    assert.doesNotThrow(() => validateComponent(withOpen(good), "j3field"));
  }
  for (const pointer of ["fine", "mouse", "pen", "", true, null, undefined, ["touch"], { only: "touch" }]) {
    assert.throws(() => validateComponent(withOpen({ ...open, pointer }), "j3field"), /v138Open/, String(pointer));
  }
  // A191: no hover or focus openers.
  assert.throws(() => validateComponent(withOpen({ ...open, by: "hover" }), "j3field"), /unknown keys by/);
});

test("the v1.38 trigger opens by tap, by click, or by a touch pointerdown and a click in the page", async () => {
  const { openV138Trigger } = await import("../scripts/tooling/parity.mjs");
  const log = [];
  class PointerEvent {
    constructor(type, init) { Object.assign(this, init, { type }); }
  }
  const element = {
    ownerDocument: { defaultView: { PointerEvent } },
    getBoundingClientRect: () => ({ x: 10, y: 20, width: 40, height: 10 }),
    dispatchEvent: event => log.push(event), click: () => log.push("element click"),
  };
  const clock = [];
  const trigger = {
    tap: async () => log.push("tap"), click: async () => log.push("mouse click"), evaluate: async fn => { clock.push("open"); fn(element); },
    page: () => ({ clock: { setFixedTime: async time => clock.push(time) } }),
  };
  const opened = async (open, touch) => { log.length = 0; await openV138Trigger(trigger, open, { touch }); return [...log]; };
  assert.deepEqual(await opened({}, true), ["tap"]);
  assert.deepEqual(await opened({}, false), ["mouse click"]);
  assert.deepEqual(await opened({ pointer: "touch" }, true), ["tap"]);
  const [down, click, ...rest] = await opened({ pointer: "touch" }, false);
  assert.equal(down.type, "pointerdown");
  assert.equal(down.pointerType, "touch");
  assert.equal(down.bubbles, true);
  assert.equal(click, "element click");
  assert.deepEqual(rest, []);
  // Vue drops an event whose time is not later than its handler's, and the tool's clock stands still: without a step
  // forward v1.38 ignores the tap and follows the link.
  assert.deepEqual(clock, [visualClock + 1, "open"], "only the touch opener moves the clock, before it opens");
});

test("a touch-opened state's fixed card follows the holder by a resize before the root is read again; others get none", async () => {
  const { placeKitRoot } = await import("../scripts/tooling/parity.mjs");
  // The card is fixed: a resize puts it 5 px right of and 7 px below the holder. As under KIT_MOTION_CSS, both move by
  // a transition, so they are still drawn at the old place until it is finished.
  const place = follow => {
    const holder = { dataset: { x: "0", y: "0" }, style: {} };
    let drawnHolder = { x: 0, y: 0 };
    let target = { x: 5, y: 7 };
    let card = target;
    let resizes = 0;
    const before = Object.fromEntries(["document", "window"].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    globalThis.document = {
      querySelector: () => ({ getBoundingClientRect: () => card }),
      getElementById: id => id === "parity-at" ? holder : null,
      getAnimations: () => [
        { effect: { getComputedTiming: () => ({ endTime: 0.01 }) }, finish: () => {
          drawnHolder = { x: Number(holder.dataset.x), y: Number(holder.dataset.y) };
          card = target;
        } },
        // A spinner never ends, and finishing it throws.
        { effect: { getComputedTiming: () => ({ endTime: Infinity }) }, finish: () => { throw new Error("InvalidStateError"); } },
      ],
    };
    globalThis.window = {
      dispatchEvent: event => {
        assert.equal(event.type, "resize");
        resizes++;
        target = { x: drawnHolder.x + 5, y: drawnHolder.y + 7 };
      },
    };
    try {
      return { placed: placeKitRoot({ selector: "#card", at: { x: 100, y: 200 }, scroller: null, contentSize: null, ...(follow ? { follow } : {}) }), resizes };
    } finally {
      for (const [name, descriptor] of Object.entries(before)) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
      }
    }
  };
  const followed = place(true);
  assert.deepEqual(followed.placed, { x: 100, y: 200 });
  assert.ok(followed.resizes > 0);
  assert.deepEqual(place(false), { placed: { x: 5, y: 7 }, resizes: 0 });
});

test("a component without the field keeps exactly its captures, verdict and summary", () => {
  const spec = description();
  const { captures, taken, verdict, md } = run(spec, NARROW);
  assert.equal(taken.length, 6);
  assert.deepEqual(parityLib.planCapture(spec, "tap", { width: 1440, touch: false, dpr: 1, scale: 1 }), {
    state: "tap", inventory: "Tap", profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 },
  });
  assert.deepEqual(verdict, { pass: true, problems: [], stale: [] });
  assert.ok(captures.every(c => !("notApplicable" in c)));
  assert.deepEqual(Object.keys(captures[0]), ["state", "inventory", "profile", "differences", "pixels", "facts", "rectDeltas",
    "unexpected", "allowed", "rasterOnly", "rectsAllowed", "shifted", "shiftAttempts", "shiftResults", "pass", "status"]);
  const row = (state, name) => `| ${state} | ${name} | equal | 0 changed | – | – | pass |`;
  assert.equal(md, [
    "# v1.38 parity: J3Field: widths 1440, 412; DPR 1; touch yes at 412; scales 1; states rest, tap; narrow run, not the full Job C matrix",
    "",
    "Route /components/j3field/ (v1.38 #j3field); kit /tests/browser/parity.ts.",
    "Result: **PASS**, 6 of 6 captures pass.",
    "",
    "| State | Profile | Values | Pixels | Allowed (ruling) | Unexpected | Result |",
    "|---|---|---|---|---|---|---|",
    ...["w1440-dpr1-s1", "w412-dpr1-s1", "w412-touch-dpr1-s1"].flatMap(name => [row("rest", name), row("tap", name)]),
    "",
    "## Raster-only captures (A48)",
    "",
    "Component j3field: 0 raster-only captures (0 changed px); no previous run on Chromium 160.0.",
    "- state rest: 0 captures, 0 changed px",
    "- state tap: 0 captures, 0 changed px",
    "",
  ].join("\n"));
  assert.equal(parityLib.summarizeNotApplicable(captures).count, 0);
});

test("saved summaries take the not applicable shape and refuse one that claims a result", t => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "parity-pointer-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { captures } = run(description(TOUCH), NARROW);
  const summary = { component: "j3field", environment: { browser: "160.0" }, captures };
  const load = edit => {
    const copy = JSON.parse(JSON.stringify(summary));
    edit?.(copy.captures.find(c => c.status === "not applicable"));
    const file = path.join(dir, "summary.json");
    writeFileSync(file, JSON.stringify(copy));
    return loadPreviousSummary(file);
  };
  const previous = load();
  assert.equal(previous.captures.filter(c => c.status === "not applicable").length, 2);
  for (const [label, edit] of [
    ["claims to pass", c => { c.pass = true; }],
    ["passing status", c => { c.status = "pass"; }],
    ["raster-only status", c => { c.status = "raster-only"; }],
    ["raster-only flag", c => { c.rasterOnly = true; }],
    ["not comparable too", c => { c.notComparable = { reason: "x" }; }],
    ["compared pixels", c => { c.pixels = { changed: 1 }; }],
    ["no metadata", c => { delete c.notApplicable; }],
    ["no ruling", c => { delete c.notApplicable.ruling; }],
    ["applicable profile", c => { c.notApplicable.only = "fine"; }],
    ["no profile", c => { delete c.profile; }],
  ]) assert.throws(() => load(edit), /Cannot read --previous/, label);
  // A profile that is no longer captured is a coverage change; an unchanged run is not.
  const options = { componentId: "j3field", browser: "160.0", previous, states: ["rest", "tap"] };
  assert.equal(summarizeRasterOnly(captures, options).coverageChanged, false);
  assert.equal(summarizeRasterOnly(run(description(), NARROW).captures, options).coverageChanged, true);
});

test("the hosted report counts not applicable captures apart, and one that claims a pass as failed", () => {
  const { captures } = run(description(TOUCH), NARROW);
  assert.deepEqual(summarizeCaptures({ captures }), { total: 6, passed: 4, rasterOnly: 0, failed: 0, notComparable: 0, other: 0, notApplicable: 2 });
  assert.deepEqual(summarizeCaptures({ captures: [{ status: "not applicable", pass: true }] }),
    { total: 1, passed: 0, rasterOnly: 0, failed: 1, notComparable: 0, other: 0 });
});
