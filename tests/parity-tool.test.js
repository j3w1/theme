import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkOutput, compareValues, judge, loadComponent, parseArgs, profileName, profiles, readReference, Refusal,
  REFERENCE_SHA256, summaryMarkdown, validateComponent,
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
