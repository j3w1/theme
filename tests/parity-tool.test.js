import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  captureFacts, checkOutput, compareValues, DPRS, holderWidth, judge, KIT_MOTION_CSS, kitProps, loadComponent, matrixName, parseArgs,
  profileName, profiles, readReference, Refusal, REFERENCE_SHA256, summaryMarkdown, targetOf, validateComponent, fixtureInputs, splitInputs, notData, declaredProps, wholePixelShift,
  wholePixelStep,
} from "../scripts/tooling/parity-lib.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const tool = path.join(repo, "scripts/tooling/parity.mjs");

// The pinned page is never in the repository or CI, so these runs stop at the refusals, before any browser starts.
function scratch(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "parity-tool-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, "design"));
  const reference = path.join(dir, "design", "docs-site-v1.38.html");
  writeFileSync(reference, "<!doctype html><title>not the pinned v1.38 page</title>\n");
  return { dir, reference };
}

const runTool = (...args) => spawnSync(process.execPath, [tool, ...args], { cwd: repo, encoding: "utf8" });

test("the parity tool refuses a v1.38 page whose SHA-256 is not the pinned one and writes nothing", t => {
  const { dir, reference } = scratch(t);
  const out = path.join(dir, "evidence", "j3thumbnail");
  const result = runTool("--v138", reference, "--out", out, "--component", "j3thumbnail");
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, new RegExp(`Refused .*: SHA-256 [0-9a-f]{64} is not the pinned v1.38 page ${REFERENCE_SHA256}`));
  assert.equal(existsSync(out), false);
  assert.throws(() => readReference(reference), Refusal);
  assert.throws(() => readReference(path.join(dir, "absent.html")), /Cannot read the v1.38 page/);
});

test("the parity tool refuses output inside the repository, also through a symlink, before reading the page", t => {
  const { dir, reference } = scratch(t);
  for (const out of [path.join(repo, "test-results", "parity"), path.join(repo, "packages/ui/tests/parity/out"), repo]) {
    const result = runTool("--v138", reference, "--out", out, "--component", "j3thumbnail");
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /is inside the repository/);
    assert.doesNotMatch(result.stderr, /SHA-256/);
  }
  const link = path.join(dir, "linked-repo");
  symlinkSync(repo, link, "dir");
  assert.throws(() => checkOutput(path.join(link, "evidence")), /is inside the repository/);
  assert.throws(() => checkOutput(path.join(dir, "design", "out"), { reference }), /reference's folder/);
  const beside = runTool("--v138", reference, "--out", path.join(dir, "design", "out"), "--component", "j3thumbnail");
  assert.equal(beside.status, 2, beside.stderr);
  assert.match(beside.stderr, /reference's folder/);
  const full = path.join(dir, "out", "full");
  mkdirSync(full, { recursive: true });
  writeFileSync(path.join(full, "summary.md"), "earlier run\n");
  assert.throws(() => checkOutput(full), /is not empty/);
  assert.equal(checkOutput(path.join(dir, "out", "new")), path.join(dir, "out", "new"));
});

test("arguments take only the Job C matrix values and name every profile", () => {
  const options = parseArgs(["--v138", "a.html", "--out", "o", "--component", "j3thumbnail", "--dpr", "1,1.5", "--touch"]);
  assert.deepEqual(options.widths, [1440, 1280, 1024, 412]);
  const names = profiles(options).map(profileName);
  assert.equal(names.length, 10);
  assert.ok(names.includes("w412-touch-dpr1.5-s1") && names.includes("w1024-dpr1-s1"));
  assert.throws(() => parseArgs(["--v138", "a", "--out", "o", "--component", "x", "--widths", "800"]), /--widths 800 is not one of/);
  assert.throws(() => parseArgs(["--v138", "a", "--out", "o", "--component", "x", "--dpr", "3"]), /--dpr 3/);
  assert.throws(() => parseArgs(["--v138", "a", "--out", "o", "--component", "x", "--scale", "1.5"]), /--scale 1.5/);
  assert.throws(() => parseArgs(["--out", "o", "--component", "x"]), /Missing --v138/);
  assert.throws(() => parseArgs(["--v138", "a", "--out", "o", "--component", "X Y"]), /kebab-case/);
});

const capture = (state, differences, changed = 0) => ({
  state, profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, differences, pixels: { changed, v138Size: "8x8", kitSize: "8x8" },
});
const ring = { part: "root", property: "outline-offset", v138: "1px", kit: "2px" };

test("only differences an allow-list entry names with its ruling pass; stale entries and zero specimens fail", () => {
  const allow = [{ ruling: "A14 focus ring", state: "focus", part: "root", property: "outline-offset" }];
  let verdict = judge([capture("rest", []), capture("focus", [ring])], allow, ["rest", "focus"]);
  assert.equal(verdict.pass, true, verdict.problems.join("; "));
  // The same difference in a state the entry does not name fails.
  verdict = judge([capture("rest", [ring])], allow, ["rest", "focus"]);
  assert.equal(verdict.pass, false);
  // A pixel difference needs its own entry, even when every value difference is allowed.
  const pixels = capture("focus", [ring], 12);
  verdict = judge([pixels], allow, ["focus"]);
  assert.equal(verdict.pass, false);
  assert.equal(pixels.unexpected[0].property, "pixels");
  assert.equal(judge([capture("focus", [ring], 12)], [...allow, { ruling: "A14 focus ring", state: "focus", pixels: true }], ["focus"]).pass, true);
  // An entry that matches nothing in the captured states fails; one for a state not captured is not exercised.
  verdict = judge([capture("focus", [])], allow, ["focus"]);
  assert.deepEqual(verdict.problems, ['Stale allow-list entry: "A14 focus ring" matched no difference']);
  assert.equal(judge([capture("rest", [])], allow, ["rest"]).pass, true);
  assert.deepEqual(judge([], [], ["rest"]).problems, ["Zero specimens were captured"]);
  const failed = { ...capture("rest", []), error: "#x matched 0, expected 1" };
  assert.equal(judge([failed], [], ["rest"]).pass, false);
});

test("values compare part by property, and silent outlines are not compared", () => {
  const part = (extra = {}) => ({ width: 72, "outline-style": "none", "outline-color": "rgb(1, 1, 1)", "border-top-width": "1px", ...extra });
  assert.deepEqual(compareValues({ root: part() }, { root: part({ "outline-color": "rgb(2, 2, 2)" }) }), []);
  assert.deepEqual(compareValues({ root: part() }, { root: part({ "border-top-width": "2px" }) }),
    [{ part: "root", property: "border-top-width", v138: "1px", kit: "2px" }]);
  assert.deepEqual(compareValues({ root: part(), image: part() }, { root: part() }), [{ part: "image", property: "present", v138: "yes", kit: "no" }]);
  assert.deepEqual(compareValues({ input: { hover: "false" } }, { input: { hover: "true" } }, { skip: ["input"] }), []);
});

test("every committed parity description is valid, and an allowance must name its ruling", async () => {
  const thumbnail = await loadComponent("j3thumbnail");
  assert.deepEqual(Object.keys(thumbnail.states), ["rest", "hover", "focus"]);
  const broken = structuredClone(thumbnail);
  broken.allow = [{ part: "root", property: "width" }];
  assert.throws(() => validateComponent(broken, "j3thumbnail"), /names its ruling/);
  broken.allow = [{ ruling: "x", part: "nope", property: "width" }];
  assert.throws(() => validateComponent(broken, "j3thumbnail"), /unknown part/);
  await assert.rejects(loadComponent("no-such-component"), /No parity description/);
});

test("a child named ..something is inside: output in <repo>/..x or <reference folder>/..x is refused (#193 a2.1)", t => {
  const { dir, reference } = scratch(t);
  assert.throws(() => checkOutput(path.join(repo, "..parity-out")), /is inside the repository/);
  assert.throws(() => checkOutput(path.join(dir, "design", "..x"), { reference }), /reference's folder/);
  assert.throws(() => checkOutput(path.join(dir, "design", "..x", "deeper"), { reference }), /reference's folder/);
  // A real sibling with a dotted name stays allowed.
  assert.equal(checkOutput(path.join(dir, "..x"), { reference }), path.join(dir, "..x"));
  const out = path.join(repo, `..parity-out-${process.pid}`);
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const result = runTool("--v138", reference, "--out", out, "--component", "j3thumbnail");
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /is inside the repository/);
  assert.doesNotMatch(result.stderr, /SHA-256/);
  assert.equal(existsSync(out), false);
});

const profile = (extra = {}) => ({ width: 1440, touch: false, dpr: 1, scale: 1, ...extra });
const shot = (state, changed, { sha = "a".repeat(64), v138Size = "168x128", kitSize = "80x62", ...extra } = {}) => ({
  state, profile: profile(extra), differences: [], pixels: { changed, v138Size, kitSize, kitSha256: sha },
});
const width = (v138, kit) => ({ part: "root", property: "width", v138, kit });

test("a value allowance pins the exact v1.38 and kit values; any other value fails (#193 a2.2)", () => {
  const allow = [{ ruling: "A15 width", state: "*", part: "root", property: "width", v138: 160, kit: 72 }];
  assert.equal(judge([{ ...capture("rest", [width(160, 72)]) }], allow, ["rest"]).pass, true);
  // The kit regresses from 72 to 96 px: the ruling named 72, so the run fails.
  const regressed = capture("rest", [width(160, 96)]);
  let verdict = judge([regressed], allow, ["rest"]);
  assert.equal(verdict.pass, false);
  assert.deepEqual(regressed.unexpected, [width(160, 96)]);
  // So does a different v1.38 value, or the same values on another property.
  assert.equal(judge([capture("rest", [width(158, 72)])], allow, ["rest"]).pass, false);
  assert.equal(judge([capture("rest", [{ ...width(160, 72), property: "height" }])], allow, ["rest"]).pass, false);
  // An exact string pin: object-fit cover to contain is not the ruled colour change.
  const colour = [{ ruling: "A15 line", part: "root", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(152, 111, 114)" }];
  assert.equal(judge([capture("rest", [{ part: "root", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(152, 111, 114)" }])], colour, ["rest"]).pass, true);
  assert.equal(judge([capture("rest", [{ part: "root", property: "border-top-color", v138: "rgb(72, 43, 43)", kit: "rgb(229, 57, 53)" }])], colour, ["rest"]).pass, false);
  // An unused pinned allowance still fails.
  verdict = judge([capture("rest", [])], allow, ["rest"]);
  assert.deepEqual(verdict.problems, ['Stale allow-list entry: "A15 width" matched no difference']);
  assert.equal(verdict.pass, false);
});

test("a pixel allowance pins the crop sizes and the kit crop's SHA-256 or changed count per profile (#193 a2.2)", () => {
  const sha = "b".repeat(64);
  const bySha = [{ ruling: "A15 size", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", kitSha256: sha } } }];
  assert.equal(judge([shot("rest", 17897, { sha })], bySha, ["rest"]).pass, true);
  // Another kit image, another crop size, or a profile the entry does not pin: unexpected pixels.
  assert.equal(judge([shot("rest", 17897, { sha: "c".repeat(64) })], bySha, ["rest"]).pass, false);
  assert.equal(judge([shot("rest", 17897, { sha, kitSize: "104x80" })], bySha, ["rest"]).pass, false);
  assert.equal(judge([shot("rest", 17897, { sha, v138Size: "170x128" })], bySha, ["rest"]).pass, false);
  const other = shot("rest", 17897, { sha, dpr: 1.5 });
  const verdict = judge([shot("rest", 17897, { sha }), other], bySha, ["rest"]);
  assert.equal(verdict.pass, false);
  assert.equal(other.unexpected[0].property, "pixels");
  assert.equal(judge([shot("rest", 17897, { sha, touch: true, width: 1440 })], bySha, ["rest"]).pass, false);
  assert.equal(judge([shot("rest", 17897, { sha, scale: 2 })], bySha, ["rest"]).pass, false);
  // The changed-count form: the exact count and sizes pass, one more pixel fails.
  const byCount = [{ ruling: "A15 size", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", changed: 17897 } } }];
  assert.equal(judge([shot("rest", 17897)], byCount, ["rest"]).pass, true);
  assert.equal(judge([shot("rest", 17898)], byCount, ["rest"]).pass, false);
  // A pinned profile that ran without a pixel difference is stale; one this run did not capture is not exercised.
  assert.deepEqual(judge([shot("rest", 0)], byCount, ["rest"]).problems,
    ['Stale allow-list entry: "A15 size" matched no difference at w1440-dpr1-s1']);
  assert.equal(judge([shot("rest", 0, { width: 1280 })], byCount, ["rest"]).pass, true);
});

test("a description whose allowance does not pin exact values is refused (#193 a2.2)", async () => {
  const thumbnail = await loadComponent("j3thumbnail");
  const refused = allow => {
    const spec = { ...structuredClone(thumbnail), allow };
    assert.throws(() => validateComponent(spec, "j3thumbnail"), Refusal, JSON.stringify(allow));
  };
  refused([{ ruling: "x", part: "root", property: "width" }]);
  refused([{ ruling: "x", part: "root", property: "width", v138: 160 }]);
  refused([{ ruling: "x", part: "root", property: "width", kit: 72 }]);
  refused([{ ruling: "x", part: "root", property: "width", v138: { any: true }, kit: 72 }]);
  refused([{ ruling: "x", state: "rest", pixels: true }]);
  refused([{ ruling: "x", state: "rest", pixels: {} }]);
  refused([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62" } } }]);
  refused([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", kitSha256: "abc" } } }]);
  refused([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", changed: 0 } } }]);
  refused([{ ruling: "x", state: "rest", pixels: { "w800-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", changed: 3 } } }]);
  refused([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", changed: 3, near: true } } }]);
  refused([{ ruling: "x", state: "rest", part: "root", property: "width", v138: 160, kit: 72, dprs: [1] }]);
  const pinned = { ...structuredClone(thumbnail), allow: [
    { ruling: "x", part: "root", property: "width", v138: 160, kit: 72 },
    { ruling: "x", state: "rest", pixels: { "w412-touch-dpr1.5-s2": { v138Size: "168x128", kitSize: "80x62", kitSha256: "d".repeat(64) } } },
  ] };
  validateComponent(pinned, "j3thumbnail");
});

test("the summary's first line names the matrix run; system fonts are a value difference (#193 a2.7, a2.8)", () => {
  const component = { kit: { component: "J3Thumbnail" }, route: "/components/j3thumbnail/", v138: { hash: "j3thumbnail" } };
  const verdict = { pass: true, problems: [] };
  const narrow = summaryMarkdown({ component, options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3thumbnail", "--dpr", "1,1.5"]),
    states: ["rest", "hover"], captures: [], verdict }).split("\n")[0];
  assert.match(narrow, /widths 1440, 1280, 1024, 412/);
  assert.match(narrow, /DPR 1, 1\.5/);
  assert.match(narrow, /touch no/);
  assert.match(narrow, /scales 1\b/);
  assert.match(narrow, /states rest, hover/);
  assert.match(narrow, /narrow run/);
  const full = summaryMarkdown({ component, options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3thumbnail",
    "--widths", "1440,1280,1024,412,1600", "--dpr", "1,1.25,1.5,2", "--scale", "0.8,1,2", "--touch"]),
  states: ["rest", "hover", "focus"], allStates: ["rest", "hover", "focus"], captures: [], verdict }).split("\n")[0];
  assert.match(full, /full Job C matrix/);
  // A part that draws in a host face is a difference, also when both sides do.
  assert.deepEqual(compareValues({ root: { "font-face": "Hack Nerd Font" } }, { root: { "font-face": "system font (Arial)" } }),
    [{ part: "root", property: "font-face", v138: "Hack Nerd Font", kit: "system font (Arial)" }]);
  assert.deepEqual(compareValues({ root: { "font-face": "system font (Arial)" } }, { root: { "font-face": "system font (Arial)" } }),
    [{ part: "root", property: "font-face", v138: "system font (Arial)", kit: "system font (Arial)" }]);
  assert.deepEqual(compareValues({ root: { "font-face": "Hack Nerd Font" } }, { root: { "font-face": "Hack Nerd Font" } }), []);
});

// Issue #214: additions to the parity tool. Each test below covers one addition and fails without it.
const field = () => ({
  id: "j3field", route: "/components/j3field/", v138: { hash: "j3field" },
  kit: {
    fixture: "/tests/browser/parity.ts", component: "J3Field", props: { id: "parity-field" },
    copy: { label: { part: "label", text: true }, hint: { part: "message", text: true } },
  },
  parts: { root: ":scope", label: ":scope > .j3-field-head > label", message: ":scope > :last-child" },
  states: {
    help: { inventory: "With help", drive: "rest", v138: "#a", kit: "#parity-field" },
    invalid: { inventory: "Invalid", drive: "rest", v138: "#b", kit: "#parity-field", props: { error: "Name is required" } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: "#c", kit: "#parity-field", props: { disabled: true } },
  },
  allow: [],
});
const pin = (extra = {}) => ({ v138Size: "168x128", kitSize: "168x128", kitSha256: "e".repeat(64), ...extra });

test("a state's own kit props merge over kit.props for that state only; copied values keep their names (#214)", () => {
  const spec = field();
  validateComponent(spec, "j3field");
  const copied = { label: "Name", hint: "Shown on invoices" };
  assert.deepEqual(kitProps(spec, spec.states.invalid, copied), { id: "parity-field", error: "Name is required", label: "Name", hint: "Shown on invoices" });
  assert.deepEqual(kitProps(spec, spec.states.disabled, copied), { id: "parity-field", disabled: true, label: "Name", hint: "Shown on invoices" });
  assert.deepEqual(kitProps(spec, spec.states.help, copied), { id: "parity-field", label: "Name", hint: "Shown on invoices" });
  // A state prop overrides kit.props for that state.
  assert.deepEqual(kitProps(spec, { props: { id: "other" } }), { id: "other" });
  for (const props of [null, [], "error", 3, new Map(), new (class Props {})()]) {
    const broken = field();
    broken.states.invalid.props = props;
    assert.throws(() => validateComponent(broken, "j3field"), /state invalid props must be a plain object/, String(props));
  }
  // A prop the description also copies from v1.38 is refused rather than silently overridden.
  const clash = field();
  clash.states.help.props = { hint: "set by hand" };
  assert.throws(() => validateComponent(clash, "j3field"), /state help props hint are copied from v1.38 too/);
});

test("kit.width gives the kit holder the v1.38 container width measured in that capture, never the specimen's own (#214)", () => {
  const widths = { container: 234, specimen: 227.328125 };
  assert.equal(holderWidth(field(), widths), null);
  const spec = field();
  spec.kit.width = "container";
  validateComponent(spec, "j3field");
  assert.equal(holderWidth(spec, widths), widths.container);
  // The specimen's own width would compare the kit's width with v1.38's own (#214 review a2.1).
  for (const width of ["specimen", "auto", "fit-content", 234, null, true]) {
    const refused = field();
    refused.kit.width = width;
    assert.throws(() => validateComponent(refused, "j3field"), /kit.width must be one of container$/, String(width));
  }
});

test("a description may not name a part input, which holds the tool's input facts (#214 review a2.4)", () => {
  const spec = field();
  spec.parts.input = ":scope input";
  assert.throws(() => validateComponent(spec, "j3field"), /part name input is reserved for the tool's input facts/);
});

test("a description sets only the component's declared props and an id hook, never another attribute (#214 reviews a2.6, a3.1, a4.1)", () => {
  // Every key Vue would fall through to the root: style and class in any spelling, a binding prefix, data-* attributes,
  // and DOM or Vue handlers, listed or not.
  const refused = ["style", "Style", "class", "CLASS", "className", "^style", ".style", "^class", ".className", "data-density",
    "data-j3-in-row", "onClick", "onUpdate:modelValue", "on-click", "onclick", "^onclick", "onpointerrawupdate", "oncopy",
    "ontoggle", "ondrag", "innerHTML", "textContent", "online", "hidden", "title"];
  for (const key of refused) {
    const value = /style/i.test(key) ? "padding: 0 5px" : "x";
    const inState = field();
    inState.states.invalid.props = { error: "Name is required", [key]: value };
    assert.throws(() => validateComponent(inState, "j3field"), /state invalid props .* are not J3Field props/, `state ${key}`);
    const inKit = field();
    inKit.kit.props = { id: "parity-field", [key]: value };
    assert.throws(() => validateComponent(inKit, "j3field"), /kit.props .* are not J3Field props/, `kit ${key}`);
    const copied = field();
    copied.kit.copy[key] = { part: "root", attribute: "style" };
    assert.throws(() => validateComponent(copied, "j3field"), /kit.copy .* are not J3Field props/, `copy ${key}`);
  }
  // A class hook is refused too: a description marks its kit with an id prop (#214 scope cut).
  const hook = field();
  hook.kit.props = { class: "parity-textfield" };
  assert.throws(() => validateComponent(hook, "j3field"), /kit.props class are not J3Field props/);
  for (const props of [null, [], "x"]) {
    const broken = field();
    broken.kit.props = props;
    assert.throws(() => validateComponent(broken, "j3field"), /kit.props must be a plain object/, String(props));
  }
  // A component with no generated contract cannot be checked, so it is refused.
  const unknown = field();
  unknown.kit.component = "J3Nothing";
  assert.throws(() => validateComponent(unknown, "j3field"), /kit.component J3Nothing has no contract in exports\/ui\/contracts/);
  // Declared props, the id hook and the slot copy are the component's API.
  const spec = field();
  spec.kit.props = { id: "parity-field", label: "Name", count: 3 };
  spec.kit.slot = "main";
  spec.kit.copy.slot = { part: "message", text: true };
  spec.states.invalid.props = { error: "Name is required", required: true, disabled: false };
  validateComponent(spec, "j3field");
});

test("a description passes only plain data: a slot is text, and no value holds a function or a Vue internal (#214 review a5)", () => {
  // A VNode-shaped object in the slot or a prop would mount a real <style> or <script> inside the kit.
  const vnode = { __v_isVNode: true, type: "style", children: ".j3-kbd{padding:0 5px!important}", props: null };
  for (const slot of [vnode, ["Ctrl", vnode], 3, null]) {
    const spec = field();
    spec.kit.slot = slot;
    assert.throws(() => validateComponent(spec, "j3field"), /kit.slot must be a string/, JSON.stringify(slot));
  }
  const places = [
    [spec => { spec.kit.props.label = vnode; }, /kit.props.label.__v_isVNode is not plain data/],
    [spec => { spec.kit.props.label = { nested: [{ __v_skip: true }] }; }, /kit.props.label.nested\[0\].__v_skip is not plain data/],
    [spec => { spec.states.invalid.props.error = () => "x"; }, /state invalid props.error is not plain data/],
    [spec => { spec.kit.props.label = new Date(0); }, /kit.props.label is not plain data/],
    [spec => { spec.kit.copy.label.extra = vnode; }, /kit.copy.label.extra.__v_isVNode is not plain data/],
  ];
  for (const [change, refusal] of places) {
    const spec = field();
    change(spec);
    assert.throws(() => validateComponent(spec, "j3field"), refusal, String(refusal));
  }
  // A component's own fixture may take inputs of its own, named in its source as parityInputs (parity-text.ts takes
  // v138Class); the same data rule holds for them, and any other key is still refused.
  assert.deepEqual(fixtureInputs("/tests/browser/parity-text.ts"), ["v138Class"]);
  assert.deepEqual(fixtureInputs("/tests/browser/parity.ts"), []);
  assert.throws(() => fixtureInputs("/tests/browser/parity-none.ts"), /The kit fixture \/tests\/browser\/parity-none.ts is not a readable file/);
  const own = field();
  own.kit.fixture = "/tests/browser/parity-text.ts";
  own.kit.copy.v138Class = { part: "root", attribute: "class" };
  validateComponent(own, "j3field");
  const leaked = field();
  leaked.kit.fixture = "/tests/browser/parity-text.ts";
  leaked.kit.props = { id: "parity-field", style: "padding: 0 5px" };
  assert.throws(() => validateComponent(leaked, "j3field"), /kit.props style are not J3Field props/);
  const vnodeInput = field();
  vnodeInput.kit.fixture = "/tests/browser/parity-text.ts";
  vnodeInput.kit.props = { id: "parity-field", v138Class: vnode };
  assert.throws(() => validateComponent(vnodeInput, "j3field"), /kit.props.v138Class.__v_isVNode is not plain data/);
});

test("the contract is the named component's own, read whole; a copy names a declared prop or the slot (#214 review a5)", () => {
  const upper = field();
  upper.kit.component = "J3FIELD";
  assert.throws(() => validateComponent(upper, "j3field"), /no contract in exports\/ui\/contracts \(none named J3FIELD\)/);
  const id = field();
  id.kit.copy.id = { part: "root", attribute: "id" };
  assert.throws(() => validateComponent(id, "j3field"), /kit.copy id are not J3Field props/);
  for (const copy of [null, [], "x"]) {
    const broken = field();
    broken.kit.copy = copy;
    assert.throws(() => validateComponent(broken, "j3field"), /kit.copy must be a plain object/, String(copy));
  }
});

test("a fixture declares its inputs as one real export of plain names, and they never travel with the props (#214 review a6)", t => {
  const root = mkdtempSync(path.join(os.tmpdir(), "parity-fixtures-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const fixture = (name, source) => { writeFileSync(path.join(root, name), source); return `/${name}`; };
  // Only a real top-level export counts: a comment or a string that looks like one does not.
  assert.deepEqual(fixtureInputs(fixture("comment.ts", '// export const parityInputs = ["cell"];\n/* export const parityInputs = ["cell"]; */\nconst a: string = "export const parityInputs = [\'cell\']";\nexport {};\n'), root), []);
  assert.deepEqual(fixtureInputs(fixture("real.ts", 'const cell: number = 1;\nexport const parityInputs = ["cell", "caseCell"];\n'), root), ["cell", "caseCell"]);
  // Binding names Vue or the DOM give meaning to are refused, as are prefixed or odd names.
  for (const name of ["style", "class", "className", "onClick", "onpointerrawupdate", "key", "ref", "id", "slot", "innerHTML", "textContent", "^style", ".style", "data-x", "Cell"]) {
    assert.throws(() => fixtureInputs(fixture("bad.ts", `export const parityInputs = [${JSON.stringify(name)}];\n`), root), /reserved or not plain names/, name);
  }
  // The declaration is one const array of string literals.
  for (const source of ['export let parityInputs = ["cell"];', 'const names = ["cell"];\nexport const parityInputs = names;', 'export const parityInputs = [`cell`];',
    'export const parityInputs = ["cell", ...["first"]];']) {
    assert.throws(() => fixtureInputs(fixture("shape.ts", `${source}\n`), root), /const array of string literals/, source);
  }
  assert.throws(() => fixtureInputs(fixture("specifier.ts", 'const parityInputs = ["style"];\nexport { parityInputs };\n'), root), /must declare parityInputs as export const/);
  assert.throws(() => fixtureInputs(fixture("broken.ts", "export const = ;\n"), root), /does not parse/);
  assert.throws(() => fixtureInputs("/", root), /is not a readable file/);
  // The tool hands inputs to the fixture apart from the props.
  assert.deepEqual(splitInputs({ id: "k", label: "Name", cell: { x: 1 } }, ["cell"]), { props: { id: "k", label: "Name" }, inputs: { cell: { x: 1 } } });
});

test("plain data has no cycle, accessor or exotic array, and a malformed copy or contract is refused, not a crash (#214 review a6)", t => {
  const cyclic = { a: 1 };
  cyclic.self = cyclic;
  assert.equal(notData({ label: cyclic }, "kit.props"), "kit.props.label.self is cyclic");
  const shared = { x: 1 };
  assert.equal(notData({ a: shared, b: shared }, "kit.props"), null);
  assert.equal(notData(Object.defineProperty({}, "label", { get: () => "x", enumerable: true }), "kit.props"), "kit.props.label is an accessor, not plain data");
  class List extends Array {}
  assert.equal(notData({ items: List.from(["a"]) }, "kit.props"), "kit.props.items is not plain data");
  assert.equal(notData({ items: Object.assign(["a"], { style: "x" }) }, "kit.props"), "kit.props.items[style] is not plain data");
  assert.equal(notData({ [Symbol("x")]: 1 }, "kit.props"), "kit.props.Symbol(x) is not plain data");
  const spec = field();
  spec.kit.props = { id: "parity-field", label: cyclic };
  assert.throws(() => validateComponent(spec, "j3field"), /kit.props.label.self is cyclic/);
  const nullCopy = field();
  nullCopy.kit.copy.label = null;
  assert.throws(() => validateComponent(nullCopy, "j3field"), /kit.copy.label must be a plain object naming a part/);
  // A contract that does not parse is a refusal that names the regeneration.
  const root = mkdtempSync(path.join(os.tmpdir(), "parity-contracts-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "exports/ui/contracts"), { recursive: true });
  writeFileSync(path.join(root, "exports/ui/contracts/j3field.json"), "{ not json");
  assert.throws(() => declaredProps("J3Field", root), error => error instanceof Refusal && /does not parse .*run pnpm run generate/.test(error.message));
});

test("pixel pins are strict: no null or empty pixels, no scope that contradicts a pin, kitSha256 in every pin (#214, #193 a4)", async () => {
  const thumbnail = await loadComponent("j3thumbnail");
  const refused = (allow, message) => {
    const spec = { ...structuredClone(thumbnail), allow };
    assert.throws(() => validateComponent(spec, "j3thumbnail"), message, JSON.stringify(allow));
  };
  const accepted = allow => validateComponent({ ...structuredClone(thumbnail), allow }, "j3thumbnail");
  const value = { ruling: "x", part: "root", property: "width", v138: 160, kit: 72 };
  for (const pixels of [null, undefined, [], [pin()], "w1440-dpr1-s1", 1]) {
    refused([{ ...value, pixels }], /mixes pixels with a value/);
    refused([{ ruling: "x", state: "rest", pixels }], /pixels must map each profile name/);
  }
  refused([{ ruling: "x", state: "rest", pixels: new Map([["w1440-dpr1-s1", pin()]]) }], /pixels must map each profile name/);
  // A scope its own pins contradict.
  refused([{ ruling: "x", touch: true, pixels: { "w1440-dpr1-s1": pin() } }], /pixels w1440-dpr1-s1 contradicts its touch true/);
  refused([{ ruling: "x", touch: false, pixels: { "w412-touch-dpr1-s1": pin() } }], /contradicts its touch false/);
  refused([{ ruling: "x", width: 1280, pixels: { "w1440-dpr1-s1": pin() } }], /contradicts its width 1280/);
  refused([{ ruling: "x", width: "1440", pixels: { "w1440-dpr1-s1": pin() } }], /contradicts its width 1440/);
  refused([{ ruling: "x", dpr: 2, pixels: { "w1440-dpr1-s1": pin(), "w1440-dpr2-s1": pin() } }], /pixels w1440-dpr1-s1 contradicts its dpr 2/);
  refused([{ ruling: "x", scale: 2, pixels: { "w1440-dpr1-s1": pin() } }], /contradicts its scale 2/);
  accepted([{ ruling: "x", state: "hover", touch: false, width: 1440, dpr: 1, scale: 1, pixels: { "w1440-dpr1-s1": pin() } }]);
  // The changed count alone no longer pins a crop; it stays as an extra pin beside the SHA-256.
  refused([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "168x128", kitSize: "80x62", changed: 3 } } }], /needs kitSha256/);
  accepted([{ ruling: "x", state: "rest", pixels: { "w1440-dpr1-s1": pin({ changed: 3 }) } }]);
  // judge no longer throws on a null pixels key that reached it without validation: the entry is stale (#193 a4.1).
  assert.deepEqual(judge([capture("rest", [])], [{ ruling: "x", state: "rest", pixels: null }], ["rest"]).problems,
    ['Stale allow-list entry: "x" matched no difference']);
});

test("the kit holder reads reduced motion with near-zero transitions, and a state may drive a listed part (#214, C2-04)", () => {
  assert.match(KIT_MOTION_CSS, /^@media \(prefers-reduced-motion: reduce\) \{/);
  assert.match(KIT_MOTION_CSS, /#parity \*, #parity \*::before, #parity \*::after \{/);
  const duration = /transition-duration: ([\d.]+)(ms|s) !important/.exec(KIT_MOTION_CSS);
  assert.ok(duration, KIT_MOTION_CSS);
  const ms = Number(duration[1]) * (duration[2] === "s" ? 1000 : 1);
  assert.ok(ms > 0 && ms <= 0.01, `transition-duration ${ms} ms is not near zero`);
  assert.match(KIT_MOTION_CSS, /transition-delay: 0s !important/);
  // A drive target names a listed part, for both sides or per side; without one the root is driven.
  const spec = field();
  assert.equal(targetOf(spec.states.help, "kit"), "root");
  spec.states.help.drive = "hover";
  spec.states.help.target = "label";
  validateComponent(spec, "j3field");
  assert.deepEqual(["v138", "kit"].map(side => targetOf(spec.states.help, side)), ["label", "label"]);
  spec.states.help.target = { kit: "message" };
  validateComponent(spec, "j3field");
  assert.deepEqual(["v138", "kit"].map(side => targetOf(spec.states.help, side)), ["root", "message"]);
  for (const target of ["handle", { kit: "handle" }, { both: "label" }, {}, [], null, 1]) {
    const broken = field();
    broken.states.help.target = target;
    assert.throws(() => validateComponent(broken, "j3field"), /state help target must name a listed part/, JSON.stringify(target));
  }
});

test("whole-pixel placement moves a point to a whole device pixel by a step layout holds exactly (#214)", () => {
  assert.deepEqual(DPRS.map(wholePixelStep), [1, 4, 2, 0.5]);
  // J3Thumbnail at text scale 2, DPR 1: the specimen sat at y 405.28.
  assert.deepEqual(wholePixelShift({ x: 640, y: 405.28125 }, 1), { dx: 0, dy: -0.28125, step: 1 });
  for (const dpr of DPRS) {
    for (const point of [{ x: 0, y: 0 }, { x: 12.5, y: 405.28125 }, { x: 701.796875, y: 333.015625 }, { x: 99.984375, y: 1.5 }]) {
      const { dx, dy, step } = wholePixelShift(point, dpr);
      for (const [from, by] of [[point.x, dx], [point.y, dy]]) {
        assert.ok(Math.abs(by) <= step / 2, `${by} at DPR ${dpr}`);
        assert.ok(Number.isInteger((from + by) * dpr), `${from} + ${by} at DPR ${dpr}`);
        assert.ok(Number.isInteger(by * 64), `${by} is not in 1/64 px layout units`);
      }
    }
  }
});

test("--scale also takes A16's 1.15 and 1.3, which add to the Job C matrix and may be pinned (#214)", async () => {
  const base = ["--v138", "a", "--out", "o", "--component", "j3thumbnail"];
  assert.deepEqual(parseArgs([...base, "--scale", "0.8,1,1.15,1.3,2"]).scales, [0.8, 1, 1.15, 1.3, 2]);
  assert.throws(() => parseArgs([...base, "--scale", "1.2"]), /--scale 1.2 is not one of 0.8, 1, 1.15, 1.3, 2/);
  const full = parseArgs([...base, "--widths", "1440,1280,1024,412,1600", "--dpr", "1,1.25,1.5,2", "--scale", "0.8,1,1.15,1.3,2", "--touch"]);
  assert.match(matrixName(full, ["rest"]), /full Job C matrix/);
  assert.match(matrixName({ ...full, scales: [1.15, 1.3] }, ["rest"]), /narrow run/);
  assert.deepEqual(profiles({ widths: [1440], dprs: [1], scales: [1.15, 1.3], touch: false }).map(profileName), ["w1440-dpr1-s1.15", "w1440-dpr1-s1.3"]);
  const thumbnail = await loadComponent("j3thumbnail");
  validateComponent({ ...structuredClone(thumbnail), allow: [{ ruling: "x", scale: 1.15, pixels: { "w412-touch-dpr1.5-s1.15": pin() } }] }, "j3thumbnail");
});

test("every capture records B6's facts, and a pixel pin may pin the largest channel delta exactly (#214)", async () => {
  const rect = (x, y) => ({ x, y, width: 160, height: 120 });
  assert.deepEqual(captureFacts([], { root: rect(10, 20) }, { root: rect(10, 20) }, { changed: 0, maxChannelDelta: 0 }),
    { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 });
  assert.deepEqual(captureFacts([width(160, 72)], { root: rect(10, 20), image: rect(11, 21) }, { root: rect(10, 20.5) }, { changed: 9, maxChannelDelta: 3 }),
    { valuesEqual: false, rectsEqual: false, rectDifferences: ["root", "image"], maxChannelDelta: 3 });
  const noise = sha => ({ ...shot("rest", 148, { sha, v138Size: "168x128", kitSize: "168x128", scale: 2 }) });
  const at = (delta, facts = { valuesEqual: true, rectsEqual: true }) => {
    const c = noise("f".repeat(64));
    c.pixels.maxChannelDelta = delta;
    c.facts = { ...facts, rectDifferences: [], maxChannelDelta: delta };
    return c;
  };
  const allow = [{ ruling: "B6", state: "rest", pixels: { "w1440-dpr1-s2": pin({ kitSha256: "f".repeat(64), maxChannelDelta: 3 }) } }];
  validateComponent({ ...structuredClone(await loadComponent("j3thumbnail")), allow }, "j3thumbnail");
  assert.equal(judge([at(3)], allow, ["rest"]).pass, true);
  const louder = at(4);
  assert.equal(judge([louder], allow, ["rest"]).pass, false);
  assert.equal(louder.unexpected[0].maxChannelDelta, 4);
  // B6 is noise only where the tool found equal values and rects (#214 review a2.2): the same pixels with any value or
  // rect difference, or with no facts recorded, fail.
  assert.equal(judge([at(3, { valuesEqual: true, rectsEqual: false })], allow, ["rest"]).pass, false);
  assert.equal(judge([at(3, { valuesEqual: false, rectsEqual: true })], allow, ["rest"]).pass, false);
  const unrecorded = at(3);
  delete unrecorded.facts;
  assert.equal(judge([unrecorded], allow, ["rest"]).pass, false);
  // The Analyst's B6 pin names v1.38's crop too: v138Sha256 pins it exactly.
  const both = [{ ruling: "B6", state: "rest", pixels: { "w1440-dpr1-s2": pin({ v138Sha256: "a".repeat(64), kitSha256: "f".repeat(64), changed: 148, maxChannelDelta: 3 }) } }];
  validateComponent({ ...structuredClone(await loadComponent("j3thumbnail")), allow: both }, "j3thumbnail");
  const stable = at(3);
  stable.pixels.v138Sha256 = "a".repeat(64);
  assert.equal(judge([stable], both, ["rest"]).pass, true);
  const moved = at(3);
  moved.pixels.v138Sha256 = "b".repeat(64);
  assert.equal(judge([moved], both, ["rest"]).pass, false);
  // The difference and the summary name both crops' hashes, which a full B6 pin needs (#214 review a3 A2, a4 A2).
  assert.equal(moved.unexpected[0].v138Sha256, "b".repeat(64));
  assert.equal(moved.unexpected[0].kitSha256, "f".repeat(64));
  const printed = summaryMarkdown({ component: { kit: { component: "J3Thumbnail" }, route: "/components/j3thumbnail/", v138: { hash: "j3thumbnail" } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3thumbnail"]), states: ["rest"], captures: [moved],
    verdict: { pass: false, problems: [] } });
  assert.match(printed, new RegExp(`v1\\.38 sha256 ${"b".repeat(64)}, kit sha256 ${"f".repeat(64)}`));
  for (const v138Sha256 of ["abc", "A".repeat(64)]) {
    const spec = { ...structuredClone(await loadComponent("j3thumbnail")), allow: [{ ruling: "B6", pixels: { "w1440-dpr1-s2": pin({ v138Sha256 }) } }] };
    assert.throws(() => validateComponent(spec, "j3thumbnail"), /v138Sha256 must be 64 hex digits/, v138Sha256);
  }
  assert.match(summaryMarkdown({ component: { kit: { component: "J3Thumbnail" }, route: "/r/", v138: { hash: "h" }, states: {} },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3thumbnail"]), states: ["rest"], captures: [louder],
    verdict: { pass: false, problems: [] } }), /max channel delta 4\)/);
  for (const maxChannelDelta of [0, 256, 1.5, "3"]) {
    const spec = { ...structuredClone(await loadComponent("j3thumbnail")), allow: [{ ruling: "B6", pixels: { "w1440-dpr1-s2": pin({ maxChannelDelta }) } }] };
    assert.throws(() => validateComponent(spec, "j3thumbnail"), /maxChannelDelta must be a whole number from 1 to 255/, String(maxChannelDelta));
  }
});
