import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import * as parityLib from "../scripts/tooling/parity-lib.mjs";
const {
  captureFacts, checkOutput, compareValues, DPRS, holderWidth, judge, KIT_MOTION_CSS, kitProps, loadComponent, matrixName, parseArgs,
  profileName, profiles, readReference, Refusal, REFERENCE_SHA256, summaryMarkdown, partsOf, targetOf, validateComponent, fixtureInputs, splitInputs, notData, declaredProps, wholePixelShift,
  wholePixelStep, placementAfterFocus,
} = parityLib;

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

test("A68(2): border-*-color is skipped only on sides with computed width 0 or style none; visible borders and text color still compare", () => {
  const legend = (borderColor, extra = {}) => ({
    color: "rgb(240, 113, 120)",
    "border-top-width": "0px", "border-top-style": "none", "border-top-color": borderColor,
    "border-right-width": "0px", "border-right-style": "none", "border-right-color": borderColor,
    "border-bottom-width": "0px", "border-bottom-style": "none", "border-bottom-color": borderColor,
    "border-left-width": "0px", "border-left-style": "none", "border-left-color": borderColor,
    ...extra,
  });
  // J3RadioGroup error legend: 0px none on all four sides, differing border-*-color, matching danger text color -> passes.
  assert.deepEqual(
    compareValues({ legend: legend("rgb(212, 134, 139)") }, { legend: legend("rgb(240, 113, 120)") }),
    [],
  );
  // Zero width even with solid style, and style none even with non-zero width -> skipped on that side.
  assert.deepEqual(
    compareValues(
      { box: { "border-top-width": "0px", "border-top-style": "solid", "border-top-color": "rgb(1, 1, 1)", "border-right-width": "2px", "border-right-style": "none", "border-right-color": "rgb(1, 1, 1)" } },
      { box: { "border-top-width": "0px", "border-top-style": "solid", "border-top-color": "rgb(9, 9, 9)", "border-right-width": "2px", "border-right-style": "none", "border-right-color": "rgb(9, 9, 9)" } },
    ),
    [],
  );
  // Visible border on one side still fails on color even when another side on the same part is 0px none.
  assert.deepEqual(
    compareValues(
      { legend: legend("rgb(212, 134, 139)", { "border-bottom-width": "1px", "border-bottom-style": "solid" }) },
      { legend: legend("rgb(240, 113, 120)", { "border-bottom-width": "1px", "border-bottom-style": "solid" }) },
    ),
    [{ part: "legend", property: "border-bottom-color", v138: "rgb(212, 134, 139)", kit: "rgb(240, 113, 120)" }],
  );
  // One-sided visible border still reports width, style and color differences.
  assert.deepEqual(
    compareValues(
      { box: { "border-top-width": "0px", "border-top-style": "none", "border-top-color": "rgb(1, 1, 1)" } },
      { box: { "border-top-width": "1px", "border-top-style": "solid", "border-top-color": "rgb(2, 2, 2)" } },
    ),
    [
      { part: "box", property: "border-top-width", v138: "0px", kit: "1px" },
      { part: "box", property: "border-top-style", v138: "none", kit: "solid" },
      { part: "box", property: "border-top-color", v138: "rgb(1, 1, 1)", kit: "rgb(2, 2, 2)" },
    ],
  );
  // Missing width/style keys never silently suppress a color diff.
  assert.deepEqual(
    compareValues(
      { box: { "border-left-color": "rgb(1, 1, 1)" } },
      { box: { "border-left-color": "rgb(2, 2, 2)" } },
    ),
    [{ part: "box", property: "border-left-color", v138: "rgb(1, 1, 1)", kit: "rgb(2, 2, 2)" }],
  );
  // Legend text color is always compared and must still match --danger on both sides.
  assert.deepEqual(
    compareValues(
      { legend: legend("rgb(212, 134, 139)", { color: "rgb(240, 113, 120)" }) },
      { legend: legend("rgb(240, 113, 120)", { color: "rgb(212, 134, 139)" }) },
    ),
    [{ part: "legend", property: "color", v138: "rgb(240, 113, 120)", kit: "rgb(212, 134, 139)" }],
  );
});

test("J3Select A70.1 allows only the hover fill on a pointing device", async () => {
  const spec = await loadComponent("j3select");
  assert.equal(spec.states.hover?.drive, "hover");
  const fill = { part: "trigger", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgb(0, 0, 0)" };
  const pinFor = ({ profile: p }) => spec.allow.find(entry => entry.pixels)?.pixels[`w${p.width}${p.touch ? "-touch" : ""}-dpr${p.dpr}-s${p.scale}`];
  const result = (state, difference) => {
    const shot = capture(state, [difference]);
    return judge([{ ...shot, pixels: { ...pinFor(shot) } }], spec.allow, [state]).pass;
  };
  assert.equal(result("hover", fill), true);
  assert.equal(result("default", fill), false);
  assert.equal(result("hover", { ...fill, property: "border-top-color" }), false);
  assert.equal(result("hover", { ...fill, kit: "rgb(13, 7, 7)" }), false);
});

test("J3Select A70.1 hover crops pass only with their exact pins (#420)", async () => {
  const spec = await loadComponent("j3select");
  const entry = spec.allow.find(item => item.pixels);
  assert.equal(entry.id, "a70-1-trigger-hover-fill-pixels");
  assert.equal(entry.removalTrigger, "permanent");
  assert.equal(Object.keys(entry.pixels).length, 80);
  assert.ok(Object.keys(entry.pixels).every(name => !name.includes("-touch")));
  const fill = { part: "trigger", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgb(0, 0, 0)" };
  const at = (name, pixels, extra = {}) => {
    const [, width, dpr, scale] = /^w(\d+)-dpr([\d.]+)-s([\d.]+)$/.exec(name);
    return judge([{ state: "hover", profile: { width: +width, touch: false, dpr: +dpr, scale: +scale }, differences: [fill], pixels: { ...pixels, ...extra } }], spec.allow, ["hover"]);
  };
  for (const [name, pin] of Object.entries(entry.pixels)) assert.equal(at(name, pin).pass, true, name);
  const [name, pin] = Object.entries(entry.pixels)[0];
  assert.equal(at(name, pin, { changed: pin.changed + 1 }).pass, false);
  assert.equal(at(name, pin, { kitSha256: "f".repeat(64) }).pass, false);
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

test("A255: a pin may name exactly two v1.38 checksums; everything else stays one exact value (#261)", async () => {
  const [a, b, c, kit] = ["a", "b", "c", "f"].map(digit => digit.repeat(64));
  const pin = extra => ({ v138Size: "168x128", kitSize: "80x62", v138Sha256: [a, b], kitSha256: kit, changed: 775, ...extra });
  const entry = extra => [{
    id: "a255-two-forms", ruling: "A255", cause: "v1.38's own picture has two forms.", removalTrigger: "permanent",
    state: "rest", pixels: { "w1440-dpr1-s1": pin(extra) },
  }];
  const passes = (v138Sha256, { changed = 775, sha = kit } = {}) => {
    const taken = shot("rest", changed, { sha });
    taken.pixels.v138Sha256 = v138Sha256;
    return judge([taken], entry(), ["rest"]).pass;
  };
  assert.equal(passes(a), true);
  assert.equal(passes(b), true);
  assert.equal(passes(c), false, "a third v1.38 picture");
  assert.equal(passes(undefined), false, "no v1.38 checksum");
  assert.equal(passes(a, { sha: c }), false, "another kit picture");
  assert.equal(passes(a, { changed: 776 }), false, "another changed count");

  const thumbnail = await loadComponent("j3thumbnail");
  const validate = pixels => validateComponent({ ...structuredClone(thumbnail), allow: [{ ...entry()[0], pixels }] }, "j3thumbnail");
  validate({ "w1440-dpr1-s1": pin() });
  for (const forms of [[], [a], [a, a], [a, b, c]]) {
    assert.throws(() => validate({ "w1440-dpr1-s1": pin({ v138Sha256: forms }) }), /exactly two different checksums/, JSON.stringify(forms));
  }
  assert.throws(() => validate({ "w1440-dpr1-s1": pin({ v138Sha256: [a, "abc"] }) }), /v138Sha256 must be 64 hex digits/);
  assert.throws(() => validate({ "w1440-dpr1-s1": pin({ kitSha256: [kit, c] }) }), /kitSha256 must be 64 hex digits/);
  const uncounted = pin();
  delete uncounted.changed;
  assert.throws(() => validate({ "w1440-dpr1-s1": uncounted }), /needs the exact changed count/);
  assert.throws(() => validate({ "w1440-dpr1-s1": { byRunnerClass: { aws: pin() } } }), /must be one checksum here/);
});

test("A264: a two-form pin may hold two counts, and each v1.38 checksum takes only its own (#293)", async () => {
  const [a, b, c, kit] = ["a", "b", "c", "f"].map(digit => digit.repeat(64));
  const pin = extra => ({ v138Size: "168x128", kitSize: "80x62", v138Sha256: [a, b], kitSha256: kit, changed: [775, 777], ...extra });
  const entry = pixels => [{
    id: "a264-two-counts", ruling: "A264", cause: "v1.38's own picture has two forms.", removalTrigger: "permanent", state: "rest", pixels,
  }];
  const passes = (v138Sha256, changed, sha = kit) => {
    const taken = shot("rest", changed, { sha });
    taken.pixels.v138Sha256 = v138Sha256;
    return judge([taken], entry({ "w1440-dpr1-s1": pin() }), ["rest"]).pass;
  };
  assert.equal(passes(a, 775), true);
  assert.equal(passes(b, 777), true);
  assert.equal(passes(a, 777), false, "the other form's count");
  assert.equal(passes(b, 775), false, "the other form's count");
  assert.equal(passes(a, 776), false, "a third count");
  for (const changed of [775, 777]) assert.equal(passes(c, changed), false, "a third v1.38 picture");
  assert.equal(passes(a, 775, c), false, "another kit picture");

  const thumbnail = await loadComponent("j3thumbnail");
  const validate = extra => validateComponent({ ...structuredClone(thumbnail), allow: entry({ "w1440-dpr1-s1": pin(extra) }) }, "j3thumbnail");
  validate();
  for (const changed of [[], [775], [775, 775], [775, 776, 777]]) {
    assert.throws(() => validate({ changed }), /exactly two different counts/, JSON.stringify(changed));
  }
  for (const changed of [[775, 0], [775, "777"], [775, 1.5]]) assert.throws(() => validate({ changed }), /positive whole number/);
  assert.throws(() => validate({ v138Sha256: a }), /changed list needs a v138Sha256 list/);
});

test("A386: a permanent pin may name two exact kit forms, each with only its own count (#803)", async () => {
  const [a, b, c, v138] = ["a", "b", "c", "f"].map(digit => digit.repeat(64));
  const pin = extra => ({ v138Size: "168x128", kitSize: "80x62", v138Sha256: v138, kitSha256: [a, b], changed: [120, 130], ...extra });
  const entry = (pixels, extra) => [{
    id: "a386-two-kit-forms", ruling: "A386", cause: "The kit's picture has two forms.", removalTrigger: "permanent", state: "rest", pixels, ...extra,
  }];
  const passes = (kitSha256, changed, v138Sha256 = v138) => {
    const taken = shot("rest", changed, { sha: kitSha256 });
    taken.pixels.v138Sha256 = v138Sha256;
    return judge([taken], entry({ "w1440-dpr1-s1": pin() }), ["rest"]).pass;
  };
  assert.equal(passes(a, 120), true);
  assert.equal(passes(b, 130), true);
  assert.equal(passes(a, 130), false, "the other form's count");
  assert.equal(passes(b, 120), false, "the other form's count");
  assert.equal(passes(a, 125), false, "a third count");
  for (const changed of [120, 130]) assert.equal(passes(c, changed), false, "a third kit picture");
  assert.equal(passes(a, 120, c), false, "another v1.38 picture");

  const thumbnail = await loadComponent("j3thumbnail");
  const validate = (value, extra) => validateComponent({ ...structuredClone(thumbnail), allow: entry({ "w1440-dpr1-s1": value }, extra) }, "j3thumbnail");
  validate(pin());
  for (const kitSha256 of [[], [a], [a, a], [a, b, c]]) {
    assert.throws(() => validate(pin({ kitSha256 })), /exactly two different checksums/, JSON.stringify(kitSha256));
  }
  assert.throws(() => validate(pin({ kitSha256: [a, "abc"] })), /kitSha256 must be 64 hex digits/);
  for (const changed of [null, 120, [120], [120, 120], [120, 125, 130]]) {
    assert.throws(() => validate(pin({ changed })), /exactly two different counts/, JSON.stringify(changed));
  }
  assert.throws(() => validate(pin({ changed: [120, 0] })), /positive whole number/);
  const alone = /needs one v138Sha256, no orZero and no byRunnerClass/;
  assert.throws(() => validate(pin({ v138Sha256: [v138, c] })), alone);
  assert.throws(() => validate(pin({ orZero: true, maxChannelDelta: 1 })), alone);
  assert.throws(() => validate({ byRunnerClass: { aws: pin() } }), alone);
  assert.throws(() => validate(pin(), { removalTrigger: 803 }), /a kitSha256 list needs removalTrigger "permanent"/);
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

test("a state may list parts only it draws, for its own target and allow entries", async () => {
  const spec = await loadComponent("j3thumbnail");
  const [first, second] = Object.keys(spec.states);
  const withParts = (parts, extra = {}) => ({
    ...spec, allow: [], ...extra, states: { ...spec.states, [first]: { ...spec.states[first], parts, ...extra.state } },
  });
  const own = withParts({ badge: ".badge" }, { state: { target: "badge" } });
  validateComponent(own, "j3thumbnail");
  assert.deepEqual(partsOf(own, own.states[first]), { ...spec.parts, badge: ".badge" });
  assert.deepEqual(partsOf(own, own.states[second]), spec.parts);
  const entry = { id: "x", ruling: "A1", cause: "c", removalTrigger: "permanent", part: "badge", property: "color", v138: "a", kit: "b" };
  validateComponent({ ...withParts({ badge: ".badge" }), allow: [{ ...entry, state: first }] }, "j3thumbnail");
  assert.throws(() => validateComponent({ ...withParts({ badge: ".badge" }), allow: [{ ...entry, state: second }] }, "j3thumbnail"), /unknown part badge/);
  for (const parts of [{ root: ".other" }, { badge: "" }, { badge: 1 }, null, ["a"]]) {
    assert.throws(() => validateComponent(withParts(parts), "j3thumbnail"), Refusal, JSON.stringify(parts));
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

test("a focused specimen that left the whole device pixel is placed again, or the capture fails (#557, A175)", () => {
  const whole = { from: { x: 40, y: 457.5 }, step: 2, to: { x: 40, y: 458 }, whole: true, shifted: { host: "div", dx: 0, dy: 0.5 } };
  const still = { from: whole.to, step: 2, to: whole.to, whole: true, shifted: null };
  assert.deepEqual(placementAfterFocus(whole, still), whole);
  // Focus can scroll it from one whole device pixel to another: the recorded place follows.
  assert.deepEqual(placementAfterFocus(whole, { ...still, from: { x: 40, y: 456 }, to: { x: 40, y: 456 } }), { ...whole, to: { x: 40, y: 456 } });

  const moved = { from: { x: 40, y: 457 }, step: 2, to: { x: 40, y: 458 }, whole: true, shifted: { host: "div", dx: 0, dy: 1 } };
  assert.deepEqual(placementAfterFocus(whole, moved), { ...whole, afterFocus: { from: moved.from, shifted: moved.shifted } });

  const lost = { from: { x: 40, y: 457 }, step: 2, to: { x: 40, y: 457 }, whole: false, reason: "no relatively positioned ancestor" };
  assert.throws(() => placementAfterFocus(whole, lost), /left the whole device pixel after focus .*40, 457 \(no relatively positioned ancestor\)/);
  // A specimen that could not be placed before focus keeps that recorded reason; nothing new is hidden or failed.
  const never = { ...lost, reason: "host top/left is not numeric" };
  assert.equal(placementAfterFocus(never, lost), never);
  assert.equal("reason" in placementAfterFocus(never, moved), false);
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

// Issue #267: mount-boundary prop guard (R1), iterative depth bound (R2), four advisories, A32.4 overflow, A48 raster-only.
test("deep acyclic data is refused with a depth diagnostic instead of overflowing the stack, and array keys above 2^32-2 are refused (#267 R2, A2)", () => {
  assert.equal(typeof parityLib.MAX_DATA_DEPTH, "number");
  let deep = { leaf: "ok" };
  for (let i = 0; i < 10_000; i++) deep = { next: deep };
  const found = notData(deep, "kit.props.label");
  assert.match(String(found), /kit\.props\.label.*maximum data depth/);
  const spec = field();
  spec.kit.props = { id: "parity-field", label: deep };
  assert.throws(() => validateComponent(spec, "j3field"), error => error instanceof Refusal && /maximum data depth/.test(error.message));
  // Valid array indices pass; 2^32 - 1 (4294967295) is outside JS array-index range and is refused.
  assert.equal(notData({ items: ["a", "b"] }, "kit.props"), null);
  for (const badIndex of ["4294967295", "4294967296"]) {
    const arr = ["a"];
    arr[badIndex] = "extra";
    assert.equal(notData({ items: arr }, "kit.props"), `kit.props.items[${badIndex}] is not plain data`);
  }
});

test("reserved input names are compared case-insensitively and unsupported named parityInputs exports are refused (#267 A1)", t => {
  const root = mkdtempSync(path.join(os.tmpdir(), "parity-a1-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const fixture = (name, source) => { writeFileSync(path.join(root, name), source); return `/${name}`; };
  for (const mixed of ["sTyle", "cLass", "classNAME", "innerHtml", "outerHTML", "innerTEXT", "textcontent", "kEy", "rEf", "iD", "sLot", "iS"]) {
    assert.throws(() => fixtureInputs(fixture("mixed.ts", `export const parityInputs = [${JSON.stringify(mixed)}];\n`), root),
      /reserved or not plain names/, mixed);
  }
  for (const unsupported of [
    'export function parityInputs() { return ["x"]; }\n',
    'export class parityInputs {}\n',
    'export const { parityInputs } = { parityInputs: ["x"] };\n',
    'export const [parityInputs] = [["x"]];\n',
    'export * as parityInputs from "./other";\n',
    'export enum parityInputs { A = "a" }\n',
    'export namespace parityInputs { export const x = 1; }\n',
  ]) {
    assert.throws(() => fixtureInputs(fixture("unsupported.ts", unsupported), root),
      /must declare parityInputs as export const/, unsupported);
  }
});

test("prop/input collision, J3Text input read and CLI-to-fixture split routing are covered (#267 A3)", async t => {
  const root = mkdtempSync(path.join(os.tmpdir(), "parity-a3-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const badFixture = path.join(repo, "packages/ui/tests/browser", `__scratch-collision-${process.pid}.ts`);
  t.after(() => rmSync(badFixture, { force: true }));
  writeFileSync(badFixture, 'export const parityInputs = ["label"];\n');
  const spec = field();
  spec.kit.fixture = `/tests/browser/${path.basename(badFixture)}`;
  assert.throws(() => validateComponent(spec, "j3field"), /parityInputs label are also J3Field props/);
  // J3Text adapter reads input.inputs.v138Class rather than input.props.
  const textFixture = readFileSync(path.join(repo, "packages/ui/tests/browser/parity-text.ts"), "utf8");
  assert.match(textFixture, /\binput\.inputs\b/);
  assert.doesNotMatch(textFixture, /\binput\.props\.v138Class\b/);
  // Real CLI handoff: call mountFixtureInPage from parity.mjs directly and assert the exact outbound payload.
  const { mountFixtureInPage } = await import(new URL("../scripts/tooling/parity.mjs", import.meta.url));
  const j3text = await loadComponent("j3text");
  const declared = parityLib.declaredProps("J3Text");
  let handed = null;
  const fakePage = {
    async evaluate(_fn, arg) {
      handed = arg;
    },
  };
  await mountFixtureInPage(fakePage, {
    component: j3text,
    state: j3text.states[Object.keys(j3text.states)[0]],
    copy: { slot: "Copied text", v138Class: "j3-text bright" },
    at: { x: 10, y: 20 },
    scroller: null,
    width: null,
    declared,
  });
  assert.deepEqual(handed, {
    fixture: "/tests/browser/parity-text.ts",
    input: {
      component: "J3Text",
      props: { id: j3text.kit.props.id },
      inputs: { v138Class: "j3-text bright" },
      slot: "Copied text",
      at: { x: 10, y: 20 },
      scroller: null,
      width: null,
    },
    declaredProps: [...declared],
  });
  // A PARITY_REFUSAL error raised during page.evaluate is mapped to Refusal (exit 2) via side-channel or marker fallback independently.
  for (const [label, thrownMessage, sideChannel] of [
    ["side-channel", "fixture mount failed", "mount props style are not J3Text props"],
    ["marker-only", "PARITY_REFUSAL: mount props style are not J3Text props", null],
  ]) {
    const refusingPage = {
      async evaluate(_fn, arg) {
        if (arg !== undefined) throw new Error(thrownMessage);
        return sideChannel;
      },
    };
    await assert.rejects(
      () => mountFixtureInPage(refusingPage, {
        component: j3text,
        state: j3text.states[Object.keys(j3text.states)[0]],
        copy: { slot: "Copied text", v138Class: "j3-text bright" },
        at: { x: 10, y: 20 },
        scroller: null,
        width: null,
        declared,
      }),
      error => error instanceof Refusal && /Parity mount refused for J3Text: mount props style/.test(error.message),
      label,
    );
  }
});

test("mount-boundary guard refuses undeclared keys, freezes a single-read clone, and all committed parity descriptions validate (#267 R1)", async () => {
  const guardPath = path.join(repo, "packages/ui/tests/browser/parity-guard.ts");
  assert.equal(existsSync(guardPath), true, "parity-guard.ts must exist");
  const { validateMountProps, cloneValidatedMountProps } = await import(new URL("../packages/ui/tests/browser/parity-guard.ts", import.meta.url));
  const declared = new Set(["label", "error", "disabled", "meta"]);
  assert.equal(validateMountProps("J3Field", { id: "parity-field", label: "Name" }, declared), null);
  assert.match(String(validateMountProps("J3Field", { id: "parity-field", style: "padding: 0 5px" }, declared)), /style.*not J3Field props/);
  assert.match(String(validateMountProps("J3Field", { id: "parity-field", class: "hack" }, declared)), /class.*not J3Field props/);
  assert.match(String(validateMountProps("J3Field", { id: "parity-field", label: { __v_isVNode: true } }, declared)), /__v_isVNode is not plain data/);
  // Depth limit matches notData exactly (props container is depth 0, prop values start at depth 1).
  let depth31 = { leaf: "ok" };
  for (let i = 1; i < 31; i++) depth31 = { next: depth31 };
  const depth32 = { next: depth31 };
  assert.equal(notData({ label: depth31 }, "kit.props"), null);
  assert.equal(validateMountProps("J3Field", { label: depth31 }, declared), null);
  assert.match(String(notData({ label: depth32 }, "kit.props")), /maximum data depth \(32\)/);
  assert.match(String(validateMountProps("J3Field", { label: depth32 }, declared)), /maximum data depth \(32\)/);
  // Single-read frozen snapshot: mutating the original object or invoking a stateful props getter cannot bypass mount.
  let reads = 0;
  const statefulInput = {};
  Object.defineProperty(statefulInput, "props", {
    get() { return ++reads === 1 ? { id: "parity-field", label: "Safe", meta: { tag: "a" } } : { id: "parity-field", style: "padding: 0 5px" }; },
  });
  const snap = cloneValidatedMountProps("J3Field", statefulInput.props, declared);
  assert.equal(reads, 1);
  assert.equal(snap.ok, true);
  assert.equal(Object.isFrozen(snap.props), true);
  assert.equal(Object.isFrozen(snap.props.meta), true);
  assert.deepEqual(snap.props, { id: "parity-field", label: "Safe", meta: { tag: "a" } });
  // Shared and self-mounting fixtures read input.props only once and pass checked snapshots from assertParityProps to h().
  for (const fixtureFile of [
    "packages/ui/tests/browser/parity.ts",
    "packages/ui/tests/browser/parity-progress.ts",
    "packages/ui/tests/browser/parity-button.ts",
    "packages/ui/tests/browser/parity-labels.ts",
  ]) {
    const src = readFileSync(path.join(repo, fixtureFile), "utf8");
    const propReads = src.match(/\binput\.props\b/g) ?? [];
    assert.equal(propReads.length, 1, `${fixtureFile} must read input.props once, found ${propReads.length}`);
    assert.match(src, /const\s+(?:props|baseProps)\s*=\s*assertParityProps\(/, `${fixtureFile} must capture assertParityProps return`);
  }
  const buttonSrc = readFileSync(path.join(repo, "packages/ui/tests/browser/parity-button.ts"), "utf8");
  assert.match(buttonSrc, /assertParityProps\(componentName,\s*\{\s*\.\.\.baseProps,\s*\.\.\.props,\s*id:/);
  assert.match(buttonSrc, /setAttribute\("aria-label",\s*"Refreshing"\)/);
  assert.match(buttonSrc, /setAttribute\("aria-label",\s*"Refresh"\)/);
  const labelsSrc = readFileSync(path.join(repo, "packages/ui/tests/browser/parity-labels.ts"), "utf8");
  assert.match(labelsSrc, /h\(comp,\s*assertParityProps\(componentName,\s*\{\s*\.\.\.baseProps,\s*\.\.\.specimenProps\s*\}\)/);
  // captureV138 inspects paint containment and checks reference requests BEFORE classifying A32.4 overflow (#267 a3.3, #520 a1.7).
  const cliSrc = readFileSync(tool, "utf8");
  const captureV138Src = cliSrc.slice(cliSrc.indexOf("async function captureV138("), cliSrc.indexOf("export async function mountFixtureInPage("));
  const paintIdx = captureV138Src.indexOf("inspectZeroMarginPaint(");
  const reqIdx = captureV138Src.indexOf('requestsClean("v1.38");');
  const firstCropIdx = captureV138Src.indexOf("crop(");
  const firstCropBoxIdx = captureV138Src.indexOf("cropBox(");
  assert.ok(paintIdx >= 0 && reqIdx > paintIdx && firstCropIdx > reqIdx && (firstCropBoxIdx < 0 || firstCropBoxIdx > reqIdx),
    "captureV138 must run inspectZeroMarginPaint then requestsClean before crop/cropBox(..., 'v138')");
  const captureKitSrc = cliSrc.slice(cliSrc.indexOf("async function captureKit("), cliSrc.indexOf("async function run("));
  const kitPaintIdx = captureKitSrc.indexOf("inspectZeroMarginPaint(");
  const kitReqIdx = captureKitSrc.indexOf('requestsClean("Kit");');
  const v138DeferredIdx = captureKitSrc.indexOf('new CropOverflow("v138", v138Overflow4)');
  const kitCropIdx = captureKitSrc.indexOf('crop(result.rect, result.viewport, "kit"');
  assert.ok(kitPaintIdx >= 0 && kitReqIdx > kitPaintIdx && v138DeferredIdx > kitReqIdx && kitCropIdx > v138DeferredIdx,
    "captureKit must check requestsClean and deferred v138 overflow before attempting kit crop");
  const parityDir = path.join(repo, "packages/ui/tests/parity");
  const files = readdirSync(parityDir).filter(f => f.endsWith(".mjs")).sort();
  assert.ok(files.length > 0);
  for (const file of files) {
    const id = file.replace(/\.mjs$/, "");
    const loaded = await loadComponent(id);
    assert.equal(loaded.id, id);
  }
});

test("A32.4: crops exceeding the viewport are reported as not comparable, never pass, and cannot be pinned (#267 c5)", () => {
  assert.equal(typeof parityLib.cropBox, "function");
  const overflow = parityLib.cropBox({ x: 10, y: 10, width: 400, height: 920 }, { width: 412, height: 900 });
  assert.equal(overflow.overflow, true);
  assert.equal(overflow.reason, "not comparable (crop exceeds viewport)");
  const fits = parityLib.cropBox({ x: 10, y: 10, width: 100, height: 50 }, { width: 412, height: 900 });
  assert.deepEqual(fits.clip, { x: 6, y: 6, width: 108, height: 58 });
  const offscreen = parityLib.cropBox({ x: -10, y: 10, width: 100, height: 50 }, { width: 412, height: 900 });
  assert.equal(offscreen.overflow, undefined);
  assert.equal(offscreen.outOfBounds, true);

  const nc = {
    state: "rest",
    profile: profile({ width: 412, dpr: 1, scale: 2 }),
    differences: [],
    pixels: { changed: 0 },
    notComparable: new parityLib.CropOverflow("v138", parityLib.cropBox({ x: 0, y: 0, width: 412, height: 960 }, { width: 412, height: 900 }, 0)),
  };
  const ok = capture("rest", []);
  const mixed = judge([ok, nc], [], ["rest"]);
  assert.equal(mixed.pass, true);
  assert.equal(nc.pass, false);
  assert.equal(nc.status, "not comparable (crop exceeds viewport)");
  // All captures not comparable cannot pass.
  const onlyNc = judge([{ ...nc }], [], ["rest"]);
  assert.equal(onlyNc.pass, false);
  assert.match(onlyNc.problems.join("\n"), /Zero comparable/);
  // Attempting to pin a not-comparable capture fails.
  const pinnedNc = judge([{ ...nc }], [{ ruling: "bad pin", state: "rest", pixels: { "w412-dpr1-s2": pin() } }], ["rest"]);
  assert.equal(pinnedNc.pass, false);
  assert.match(pinnedNc.problems.join("\n"), /Cannot pin a not-comparable capture/);
  const md = summaryMarkdown({
    component: { kit: { component: "J3Prose" }, route: "/components/j3prose/", v138: { hash: "j3prose" }, states: { rest: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3prose"]),
    states: ["rest"],
    captures: [ok, nc],
    verdict: mixed,
  });
  assert.match(md, /1 of 2 captures pass, 1 not comparable \(crop exceeds viewport\)/);
  assert.match(md, /\| not comparable \(crop exceeds viewport\) \|/);
  assert.match(md, /## Not comparable \(crop exceeds viewport\)/);
});

test("A54 errors suppress stale shift allowances and attempts even before judging", () => {
  const shift = { property: "shift", dx: 1, dy: 0, ruling: "stale A54", pass: true };
  for (const error of ["blocked", "", "  "]) {
    const c = { ...capture("rest", []), error, allowed: [shift], shiftAttempts: [shift],
      unexpected: [], status: "pass", pass: true };
    const md = summaryMarkdown({ component: field(), options: { widths: [1440], dprs: [1], scales: [1] },
      states: ["rest"], captures: [c], verdict: { pass: true, problems: [] } });
    assert.doesNotMatch(md, /stale A54|crop shift|Shifted compares/);
    assert.match(md, /Result: \*\*FAIL\*\*, 0 of 1 captures pass, 1 fail/);
    assert.match(md, /\| – \| error: [^|]+ \| FAIL \|/);
    assert.equal(parityLib.summarizeShiftCompares([c]).count, 0);
    assert.equal(judge([c], [], ["rest"]).pass, false);
    assert.ok(c.error.trim());
  }
});

test("A32.4 checks for prior A54 results before clearing comparison data", () => {
  const shift = { property: "shift", dx: 1, dy: 0, pass: true };
  const overflow = { reason: parityLib.NOT_COMPARABLE_OVERFLOW, side: "v138",
    clip: { x: 0, y: 0, width: 412, height: 960 }, viewport: { width: 412, height: 900 } };
  for (const prior of [{ shifted: shift }, { shiftResults: { "1,0": shift } },
    { shiftAttempts: [shift] }, { allowed: [shift] }]) {
    const c = { state: "rest", profile: profile({ width: 412 }), differences: [], pixels: { changed: 0 },
      notComparable: new parityLib.CropOverflow("v138", parityLib.cropBox(overflow.clip, overflow.viewport, 0)), ...prior };
    assert.equal(judge([capture("rest", []), c], [], ["rest"]).pass, false);
    assert.equal(c.notComparable, undefined);
    assert.equal(c.status, "FAIL");
    assert.match(c.error, /shift/i);
  }
});

test("A48: fractional-DPR raster-only status enforces DPR, values/rects equality, 1%/2000 caps, report and same-Chromium delta (#267)", () => {
  const mk = ({ dpr = 1.5, changed = 40, v138Size = "200x100", kitSize = "200x100", maxChannelDelta = 255, valuesEqual = true, rectsEqual = true, differences = [], state = "rest", width: w = 1440 } = {}) => ({
    state,
    profile: profile({ width: w, dpr }),
    differences,
    pixels: { changed, maxChannelDelta, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual, rectsEqual, rectDifferences: rectsEqual ? [] : ["root"], maxChannelDelta },
  });
  // (1) Non-integer DPR 1.25 and 1.5 pass as raster-only (delta up to 255); DPR 1 and 2 stay exact and FAIL.
  for (const dpr of [1.25, 1.5]) {
    const c = mk({ dpr, changed: 200, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 255 }); // 200 / 20000 = 1.0%
    const v = judge([c], [], ["rest"]);
    assert.equal(v.pass, true, `dpr ${dpr}`);
    assert.equal(c.pass, true);
    assert.equal(c.status, "raster-only");
  }
  for (const dpr of [1, 2]) {
    const c = mk({ dpr, changed: 1, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 2 });
    const v = judge([c], [], ["rest"]);
    assert.equal(v.pass, false, `integer dpr ${dpr} must fail`);
    assert.equal(c.status, "FAIL");
  }
  // (2) Differing value or rect fails even at fractional DPR (even if value diff is allow-listed).
  const badVal = mk({ dpr: 1.5, changed: 5, valuesEqual: false, differences: [width(100, 102)] });
  assert.equal(judge([badVal], [{ ruling: "test", state: "rest", part: "root", property: "width", v138: 100, kit: 102 }], ["rest"]).pass, false);
  const badRect = mk({ dpr: 1.5, changed: 5, rectsEqual: false });
  assert.equal(judge([badRect], [], ["rest"]).pass, false);
  // (3) 1 % and 2,000 px caps: 201/20000 (1.005%) fails; 2000/1000000 passes; 2001/1000000 fails.
  assert.equal(judge([mk({ dpr: 1.5, changed: 201, v138Size: "200x100", kitSize: "200x100" })], [], ["rest"]).pass, false);
  assert.equal(judge([mk({ dpr: 1.25, changed: 2000, v138Size: "1000x1000", kitSize: "1000x1000" })], [], ["rest"]).pass, true);
  assert.equal(judge([mk({ dpr: 1.25, changed: 2001, v138Size: "1000x1000", kitSize: "1000x1000" })], [], ["rest"]).pass, false);
  // Existing explicit pixel pin at non-integer DPR still matches and is not stale.
  const pinnedCap = mk({ dpr: 1.5, changed: 40, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 3 });
  const pinnedVerdict = judge([pinnedCap], [{ ruling: "existing pin", state: "rest", pixels: { "w1440-dpr1.5-s1": { v138Size: "200x100", kitSize: "200x100", kitSha256: "2".repeat(64), changed: 40, maxChannelDelta: 3 } } }], ["rest"]);
  assert.equal(pinnedVerdict.pass, true);
  assert.equal(pinnedVerdict.problems.length, 0);
  // (4) Per-capture report and summary counts per component and state + count change on same Chromium.
  const r1 = mk({ state: "rest", dpr: 1.5, width: 1440, changed: 64, maxChannelDelta: 180 });
  const r2 = mk({ state: "hover", dpr: 1.25, width: 1280, changed: 30, maxChannelDelta: 90 });
  const verdict = judge([r1, r2], [], ["rest", "hover"]);
  assert.equal(verdict.pass, true);
  const previousSame = {
    component: "j3button",
    environment: { browser: "136.0.7103.25" },
    captures: [
      {
        state: "rest",
        profile: profile({ width: 1440, dpr: 1.5 }),
        status: "raster-only",
        differences: [],
        pixels: { changed: 50, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 120 },
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 120 },
      },
      {
        state: "hover",
        profile: profile({ width: 1280, dpr: 1.25 }),
        status: "pass",
        differences: [],
        pixels: { changed: 0, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 0 },
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
      },
    ],
  };
  const md = summaryMarkdown({
    component: { id: "j3button", kit: { component: "J3Button" }, route: "/components/j3button/", v138: { hash: "j3button" }, states: { rest: {}, hover: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3button", "--previous", "/tmp/prev.json"]),
    states: ["rest", "hover"],
    captures: [r1, r2],
    verdict,
    browser: "136.0.7103.25",
    previous: previousSame,
  });
  assert.match(md, /\| raster-only \|/);
  assert.match(md, new RegExp(`64 changed.*max channel delta 180.*v1\\.38 sha256 ${"1".repeat(64)}.*kit sha256 ${"2".repeat(64)}`));
  assert.match(md, /## Raster-only captures \(A48\)/);
  assert.match(md, /j3button: 2 raster-only captures \(94 changed px\); vs previous Chromium 136\.0\.7103\.25: \+1 capture, \+44 changed px/);
  assert.match(md, /state rest: 1 capture, 64 changed px \(vs previous: 0 captures, \+14 changed px\)/);
  assert.match(md, /state hover: 1 capture, 30 changed px \(vs previous: \+1 capture, \+30 changed px\)/);
  // Different capture coverage on the same Chromium version is explicitly flagged in JSON and Markdown (#267 a4.2).
  const narrowerSummary = parityLib.summarizeRasterOnly([r1], {
    componentId: "j3button", browser: "136.0.7103.25", previous: previousSame, states: ["rest"],
  });
  assert.equal(narrowerSummary.compared, true);
  assert.equal(narrowerSummary.coverageChanged, true);
  assert.match(narrowerSummary.comparisonNote, /different capture coverage/);
  const mdNarrower = summaryMarkdown({
    component: { id: "j3button", kit: { component: "J3Button" }, route: "/components/j3button/", v138: { hash: "j3button" }, states: { rest: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3button"]),
    states: ["rest"],
    captures: [r1],
    verdict: judge([r1], [], ["rest"]),
    browser: "136.0.7103.25",
    previous: previousSame,
  });
  assert.match(mdNarrower, /vs previous Chromium 136\.0\.7103\.25 \(different capture coverage\):/);
  // Different Chromium version does not compare counts across versions.
  const mdDiffBrowser = summaryMarkdown({
    component: { id: "j3button", kit: { component: "J3Button" }, route: "/components/j3button/", v138: { hash: "j3button" }, states: { rest: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3button"]),
    states: ["rest"],
    captures: [r1],
    verdict: judge([r1], [], ["rest"]),
    browser: "137.0.0.1",
    previous: previousSame,
  });
  assert.match(mdDiffBrowser, /previous run used Chromium 136\.0\.7103\.25, not 137\.0\.0\.1/);
  // Zero-count and mixed runs still report every state's count and same-Chromium delta in JSON and Markdown.
  const exactRest = capture("rest", []);
  const exactHover = capture("hover", []);
  const zeroVerdict = judge([exactRest, exactHover], [], ["rest", "hover"]);
  const previousZero = { component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [] };
  const zeroSummary = parityLib.summarizeRasterOnly([exactRest, exactHover], {
    componentId: "j3button", browser: "136.0.7103.25", previous: previousZero, states: ["rest", "hover"],
  });
  assert.equal(zeroSummary.count, 0);
  assert.equal(zeroSummary.deltaCount, 0);
  assert.deepEqual(Object.keys(zeroSummary.byState), ["rest", "hover"]);
  assert.deepEqual(zeroSummary.byState.rest, { count: 0, totalChanged: 0, deltaCount: 0, deltaChanged: 0 });
  assert.deepEqual(zeroSummary.byState.hover, { count: 0, totalChanged: 0, deltaCount: 0, deltaChanged: 0 });
  const mdZero = summaryMarkdown({
    component: { id: "j3button", kit: { component: "J3Button" }, route: "/components/j3button/", v138: { hash: "j3button" }, states: { rest: {}, hover: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3button"]),
    states: ["rest", "hover"],
    captures: [exactRest, exactHover],
    verdict: zeroVerdict,
    browser: "136.0.7103.25",
    previous: previousZero,
  });
  assert.match(mdZero, /## Raster-only captures \(A48\)/);
  assert.match(mdZero, /j3button: 0 raster-only captures \(0 changed px\); vs previous Chromium 136\.0\.7103\.25: 0 captures, 0 changed px/);
  assert.match(mdZero, /state rest: 0 captures, 0 changed px \(vs previous: 0 captures, 0 changed px\)/);
  assert.match(mdZero, /state hover: 0 captures, 0 changed px \(vs previous: 0 captures, 0 changed px\)/);
  const mixedRest = mk({ state: "rest", dpr: 1.5, changed: 20, maxChannelDelta: 50 });
  const mixedHover = capture("hover", []);
  const mixedVerdict = judge([mixedRest, mixedHover], [], ["rest", "hover"]);
  const mixedSummary = parityLib.summarizeRasterOnly([mixedRest, mixedHover], {
    componentId: "j3button", browser: "136.0.7103.25", previous: previousZero, states: ["rest", "hover"],
  });
  assert.deepEqual(Object.keys(mixedSummary.byState), ["rest", "hover"]);
  assert.equal(mixedSummary.byState.hover.count, 0);
  // A state named __proto__ is stored as an own property in byState and appears in JSON and Markdown.
  const protoCap = capture("__proto__", []);
  judge([protoCap], [], ["__proto__"]);
  const protoSummary = parityLib.summarizeRasterOnly([protoCap], { componentId: "j3button", browser: "136.0.7103.25", states: ["__proto__"] });
  assert.equal(Object.hasOwn(protoSummary.byState, "__proto__"), true);
  assert.equal(protoSummary.byState["__proto__"].count, 0);
  // --previous refuses absent, invalid, non-object, or malformed JSON files (missing profile or non-numeric pixels.changed).
  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-prev-"));
  try {
    assert.equal(parityLib.loadPreviousSummary(null), null);
    assert.throws(() => parityLib.loadPreviousSummary(path.join(prevRoot, "missing.json")), Refusal);
    const badJson = path.join(prevRoot, "bad.json");
    writeFileSync(badJson, "[]\n");
    assert.throws(() => parityLib.loadPreviousSummary(badJson), Refusal);
    const valuesLike = path.join(prevRoot, "values.json");
    writeFileSync(valuesLike, JSON.stringify({ component: "j3button", state: "rest", environment: { browser: "136.0.7103.25" } }));
    assert.throws(() => parityLib.loadPreviousSummary(valuesLike), Refusal);
    const objectCaptures = path.join(prevRoot, "bad-captures.json");
    writeFileSync(objectCaptures, JSON.stringify({ component: "j3button", environment: { browser: "136.0.7103.25" }, captures: {} }));
    assert.throws(() => parityLib.loadPreviousSummary(objectCaptures), Refusal);
    const missingProfile = path.join(prevRoot, "missing-profile.json");
    writeFileSync(missingProfile, JSON.stringify({
      component: "j3button", environment: { browser: "136.0.7103.25" },
      captures: [{ state: "rest", status: "raster-only", pixels: { changed: 12 } }],
    }));
    assert.throws(() => parityLib.loadPreviousSummary(missingProfile), Refusal);
    const nonNumericChanged = path.join(prevRoot, "bad-changed.json");
    writeFileSync(nonNumericChanged, JSON.stringify({
      component: "j3button", environment: { browser: "136.0.7103.25" },
      captures: [{ state: "rest", status: "raster-only", profile: "w1440-dpr1.5-s1", pixels: { changed: "12" } }],
    }));
    assert.throws(() => parityLib.loadPreviousSummary(nonNumericChanged), Refusal);
    const validRow = (over = {}) => ({
      state: "rest",
      status: "raster-only",
      profile: "w1440-dpr1.5-s1",
      differences: [],
      pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 40 },
      facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 40 },
      ...over,
    });
    for (const [tag, badRow] of [
      ["malformed-dpr", validRow({ profile: "w1440-dpr..-s1" })],
      ["unknown-width", validRow({ profile: "w999-dpr1.5-s1" })],
      ["bad-touch", validRow({ profile: "w1440-touch-dpr1.5-s1" })],
      ["unsafe-int", validRow({ pixels: { changed: 1e308, v138Size: "200x100", kitSize: "200x100" } })],
      ["integer-dpr-1", validRow({ profile: "w1440-dpr1-s1" })],
      ["integer-dpr-2", validRow({ profile: "w1440-dpr2-s1" })],
      ["over-2000-px", validRow({ pixels: { changed: 2001, v138Size: "1000x1000", kitSize: "1000x1000" } })],
      ["over-1-percent", validRow({ pixels: { changed: 201, v138Size: "200x100", kitSize: "200x100" } })],
      ["unequal-values", validRow({ facts: { valuesEqual: false, rectsEqual: true, rectDifferences: [] } })],
      ["unequal-rects", validRow({ facts: { valuesEqual: true, rectsEqual: false, rectDifferences: ["root"] } })],
      ["nonempty-diffs", validRow({ differences: [width(100, 102)] })],
      ["missing-facts", validRow({ facts: undefined })],
      ["missing-size", validRow({ pixels: { changed: 12 } })],
    ]) {
      const f = path.join(prevRoot, `${tag}.json`);
      writeFileSync(f, JSON.stringify({ component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [badRow] }));
      assert.throws(() => parityLib.loadPreviousSummary(f), Refusal, tag);
      const direct = parityLib.summarizeRasterOnly([r1], {
        componentId: "j3button", browser: "136.0.7103.25",
        previous: { component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [badRow] },
      });
      assert.equal(direct.compared, false, `direct ${tag} must not compare`);
    }
    const duplicateRow = path.join(prevRoot, "dup-row.json");
    writeFileSync(duplicateRow, JSON.stringify({
      component: "j3button", environment: { browser: "136.0.7103.25" },
      captures: [validRow(), validRow()],
    }));
    assert.throws(() => parityLib.loadPreviousSummary(duplicateRow), Refusal);
    // Direct summarizeRasterOnly with malformed previous does not throw or produce NaN.
    const badDirect = parityLib.summarizeRasterOnly([r1], {
      componentId: "j3button", browser: "136.0.7103.25",
      previous: { component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [{ state: "rest", status: "raster-only", pixels: { changed: "oops" } }] },
    });
    assert.equal(badDirect.compared, false);
    assert.equal(badDirect.deltaChanged, null);
    // Valid --previous directory loads its summary.json cleanly.
    const run1 = path.join(prevRoot, "run1");
    mkdirSync(run1, { recursive: true });
    writeFileSync(path.join(run1, "summary.json"), JSON.stringify(previousSame));
    const loaded = parityLib.loadPreviousSummary(run1);
    assert.equal(loaded?.environment?.browser, "136.0.7103.25");
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

test("viewportHeight gives only the named state, scale and pointer captures a taller viewport on both sides (#256)", () => {
  const { viewportOf } = parityLib;
  const tall = { viewportHeight: { 2: 1400 } };
  for (const p of profiles({ widths: [1440, 1280, 1024, 412], dprs: DPRS, scales: parityLib.TEXT_SCALES, touch: true })) {
    const usual = { width: p.width, height: p.touch ? 915 : 900 };
    assert.deepEqual(viewportOf(p, {}), usual, profileName(p));
    assert.deepEqual(viewportOf(p, tall), !p.touch && p.scale === 2 ? { width: p.width, height: 1400 } : usual, profileName(p));
  }
  // One context() helper builds the viewport for v1.38 and the kit from the same profile and state.
  const source = readFileSync(tool, "utf8");
  assert.equal(source.match(/await context\(browser, profile, origin, state\)/g)?.length, 2);
  assert.equal(source.match(/viewport: viewportOf\(profile, state\)/g)?.length, 1);

  const ok = field();
  ok.states.help.viewportHeight = { 1.15: 1000, 2: 1400 };
  validateComponent(ok, "j3field");
  for (const [bad, message] of [
    [1400, /must be a non-empty/], [{}, /must be a non-empty/], [{ 3: 1400 }, /scale 3 must be one of/],
    [{ 2: 900 }, /whole number above 900/], [{ 2: 1000.5 }, /whole number above 900/], [{ 2: "1400" }, /whole number above 900/],
    [{ 2: 4001 }, /at most 4000/],
  ]) {
    const spec = field();
    spec.states.help.viewportHeight = bad;
    assert.throws(() => validateComponent(spec, "j3field"), message, JSON.stringify(bad));
  }
});

test("viewportHeight per width leaves every other width alone (#782)", () => {
  const { viewportOf } = parityLib;
  const tall = { viewportHeight: { 2: { 412: 1000 } } };
  for (const p of profiles({ widths: [1440, 1280, 1024, 412], dprs: DPRS, scales: parityLib.TEXT_SCALES, touch: true })) {
    const height = !p.touch && p.scale === 2 && p.width === 412 ? 1000 : undefined;
    assert.deepEqual(viewportOf(p, tall), { width: p.width, height: height ?? (p.touch ? 915 : 900) }, profileName(p));
    assert.equal(parityLib.planCapture({ states: { tall } }, "tall", p).viewportHeight, height, profileName(p));
  }
  const spec = field();
  spec.states.help.viewportHeight = { 1.15: 1000, 2: { 412: 1000, 1024: 1400 } };
  validateComponent(spec, "j3field");
  for (const [bad, message] of [
    [{}, /non-empty \{ \[viewport width\]/], [{ wide: 1000 }, /non-empty \{ \[viewport width\]/], [{ 412: 900 }, /whole number above 900/],
    [{ 412: 4001 }, /at most 4000/], [{ 412: { 1: 1000 } }, /whole number above 900/],
  ]) {
    spec.states.help.viewportHeight = { 2: bad };
    assert.throws(() => validateComponent(spec, "j3field"), message, JSON.stringify(bad));
  }
});

// Issue #356: A55.1 scrollLayer flag and #267 a5.1/a5.2/a5.3 baseline tightening (A59(1) split to its own PR).
test("A55.1: scrollLayer: true drops the 2,000 px cap while keeping the 1 % cap and all other A48 conditions (#356)", () => {
  const mk = ({ dpr = 1.5, changed = 3112, v138Size = "800x500", kitSize = "800x500", scrollLayer, maxChannelDelta = 180 } = {}) => ({
    state: "rest",
    ...(scrollLayer !== undefined ? { scrollLayer } : {}),
    profile: profile({ width: 1440, dpr }),
    differences: [],
    pixels: { changed, maxChannelDelta, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta },
  });
  // 3,112 / 400,000 = 0.778% (< 1%, > 2,000 px): passes with scrollLayer: true, fails without it.
  const withFlag = mk({ scrollLayer: true, changed: 3112 });
  assert.equal(judge([withFlag], [], ["rest"]).pass, true);
  assert.equal(withFlag.status, "raster-only");
  const withoutFlag = mk({ changed: 3112 });
  assert.equal(judge([withoutFlag], [], ["rest"]).pass, false);
  assert.equal(withoutFlag.status, "FAIL");
  const falseFlag = mk({ scrollLayer: false, changed: 3112 });
  assert.equal(judge([falseFlag], [], ["rest"]).pass, false);
  // 1 % cap and fractional matrix DPR (1.25, 1.5) still hold with scrollLayer: true.
  assert.equal(judge([mk({ scrollLayer: true, changed: 4001 })], [], ["rest"]).pass, false);
  assert.equal(judge([mk({ scrollLayer: true, dpr: 1, changed: 10 })], [], ["rest"]).pass, false);
  assert.equal(judge([mk({ scrollLayer: true, dpr: 2, changed: 10 })], [], ["rest"]).pass, false);
  assert.equal(parityLib.isRasterOnly(mk({ scrollLayer: true, dpr: 1.75, changed: 10 })), false);
  // validateComponent accepts boolean scrollLayer and refuses non-boolean values.
  const okSpec = field();
  okSpec.states.help.scrollLayer = true;
  validateComponent(okSpec, "j3field");
  for (const bad of ["true", 1, null, {}]) {
    const badSpec = field();
    badSpec.states.help.scrollLayer = bad;
    assert.throws(() => validateComponent(badSpec, "j3field"), /state help scrollLayer must be a boolean/, String(bad));
  }
  // Saved baseline row with scrollLayer: true > 2,000 px (< 1%) is accepted by loadPreviousSummary.
  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-a55-"));
  try {
    const f = path.join(prevRoot, "summary.json");
    writeFileSync(f, JSON.stringify({
      component: "j3sidebarnav",
      environment: { browser: "136.0.7103.25" },
      captures: [{
        state: "rest",
        scrollLayer: true,
        profile: "w1440-dpr1.5-s1",
        status: "raster-only",
        rasterOnly: true,
        pass: true,
        differences: [],
        unexpected: [],
        allowed: [],
        pixels: { changed: 3112, v138Size: "800x500", kitSize: "800x500", maxChannelDelta: 180 },
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 180 },
      }],
    }));
    const loaded = parityLib.loadPreviousSummary(f);
    assert.equal(loaded.captures[0].pixels.changed, 3112);
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

test("saved A48 baselines reject impossible crop sizes, channel delta > 255, contradictory pin metadata, and flag unprofiled state differences (#356, #267 a5)", () => {
  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-a5-tighten-"));
  const validRow = (over = {}) => ({
    state: "rest",
    status: "raster-only",
    rasterOnly: true,
    pass: true,
    profile: "w1440-dpr1.5-s1",
    differences: [],
    unexpected: [],
    allowed: [],
    pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 40 },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 40 },
    ...over,
  });
  try {
    for (const [tag, badRow] of [
      ["zero-width", validRow({ pixels: { changed: 12, v138Size: "0x100", kitSize: "200x100", maxChannelDelta: 40 } })],
      ["array-size", validRow({ pixels: { changed: 12, v138Size: ["200x100"], kitSize: "200x100", maxChannelDelta: 40 } })],
      ["below-non-overlap", validRow({ pixels: { changed: 12, v138Size: "200x1", kitSize: "200x100", maxChannelDelta: 40 } })],
      ["delta-256", validRow({ pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 256 }, facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 256 } })],
      ["delta-0", validRow({ pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 0 }, facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 } })],
      ["missing-delta", validRow({ pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100" }, facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [] } })],
      ["non-overlap-delta-40", validRow({ pixels: { changed: 100, v138Size: "99x100", kitSize: "100x100", maxChannelDelta: 40 }, facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 40 } })],
      ["rasterOnly-false", validRow({ rasterOnly: false })],
      ["matched-pixel-pin", validRow({ allowed: [{ part: "crop", property: "pixels", ruling: "B6" }] })],
      ["null-diff-entry", validRow({ differences: [null] })],
      ["null-differences", validRow({ differences: null })],
      ["null-pass", validRow({ pass: null })],
    ]) {
      const f = path.join(prevRoot, `${tag}.json`);
      writeFileSync(f, JSON.stringify({ component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [badRow] }));
      assert.throws(() => parityLib.loadPreviousSummary(f), Refusal, tag);
    }
    // Missing maxChannelDelta and non-overlap delta < 255 fail live isRasterOnly too.
    assert.equal(parityLib.isRasterOnly(validRow({ pixels: { changed: 12, v138Size: "200x100", kitSize: "200x100" }, profile: profile({ width: 1440, dpr: 1.5 }) })), false);
    assert.equal(parityLib.isRasterOnly(validRow({ pixels: { changed: 100, v138Size: "99x100", kitSize: "100x100", maxChannelDelta: 40 }, profile: profile({ width: 1440, dpr: 1.5 }) })), false);
    // Direct summarizeRasterOnly with differences: [null] returns compared: false instead of throwing TypeError.
    const curForNull = capture("rest", []);
    judge([curForNull], [], ["rest"]);
    const nullDiffSummary = parityLib.summarizeRasterOnly([curForNull], {
      componentId: "j3button",
      browser: "136.0.7103.25",
      previous: { component: "j3button", environment: { browser: "136.0.7103.25" }, captures: [validRow({ differences: [null] })] },
      states: ["rest"],
    });
    assert.equal(nullDiffSummary.compared, false);
    // Unprofiled previous-only state flags coverageChanged: true; overlapping unprofiled state without matrix reports null.
    const cur = capture("rest", []);
    judge([cur], [], ["rest"]);
    const diffState = parityLib.summarizeRasterOnly([cur], {
      componentId: "j3button",
      browser: "136.0.7103.25",
      previous: {
        component: "j3button",
        environment: { browser: "136.0.7103.25" },
        captures: [{ state: "removed-state", status: "pass" }],
      },
      states: ["rest"],
    });
    assert.equal(diffState.coverageChanged, true);
    assert.match(diffState.comparisonNote, /different capture coverage/);
    const unknownCov = parityLib.summarizeRasterOnly([cur], {
      componentId: "j3button",
      browser: "136.0.7103.25",
      previous: {
        component: "j3button",
        environment: { browser: "136.0.7103.25" },
        captures: [{ state: "rest", status: "pass" }],
      },
      states: ["rest"],
    });
    assert.equal(unknownCov.coverageChanged, null);
    assert.match(unknownCov.comparisonNote, /capture coverage unknown/);
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

// Issue #365: A59(a) declared rectDelta allowances in A48 raster-only captures.
test("A59(a): A48 accepts declared exact rectDelta allowances (+4 px passes, undeclared +1 px and wrong delta fail, report lists deltas) (#365)", () => {
  assert.equal(typeof parityLib.rectDeltas, "function");
  const deltas = parityLib.rectDeltas(
    { root: { x: 0, y: 0, width: 200, height: 100 }, title: { x: 10, y: 12, width: 100, height: 20 } },
    { root: { x: 0, y: 0, width: 200, height: 100 }, title: { x: 10, y: 12, width: 104, height: 20 } },
  );
  assert.deepEqual(deltas, [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }]);
  const mkRectCap = (kitWidth, { dpr = 1.5, changed = 40, v138Size = "200x100", kitSize = "200x100", extraDiffs = [], extraDeltas = [] } = {}) => ({
    state: "rest",
    profile: profile({ width: 1440, dpr }),
    differences: [{ part: "title", property: "width", v138: 100, kit: kitWidth }, ...extraDiffs],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: kitWidth, delta: kitWidth - 100 }, ...extraDeltas],
    pixels: { changed, maxChannelDelta: 120, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 120 },
  });
  const allow4 = [{ ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 }];
  // Declared +4 px passes as raster-only at fractional DPR and report lists declared deltas used.
  const passCap = mkRectCap(104);
  const passVerdict = judge([passCap], allow4, ["rest"]);
  assert.equal(passVerdict.pass, true);
  assert.equal(passCap.status, "raster-only");
  assert.equal(passCap.rectsAllowed, true);
  const md = summaryMarkdown({
    component: { id: "j3list", kit: { component: "J3List" }, route: "/components/j3list/", v138: { hash: "j3list" }, states: { rest: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3list", "--dpr", "1.5"]),
    states: ["rest"],
    captures: [passCap],
    verdict: passVerdict,
    browser: "136.0.7103.25",
  });
  assert.match(md, /title rect\.width \+4 \(A56 title width \+4\)/);
  assert.match(md, /\n\nDeclared rect deltas used:\n\n- title\.width \+4 \(A56 title width \+4\): 1 capture/);
  // Coexisting unscoped exact width value entry + rectDelta entry also qualifies as raster-only without duplicating allowed entries.
  const coexistCap = mkRectCap(104);
  const coexistVerdict = judge([coexistCap], [
    { ruling: "A15 title width value", state: "rest", part: "title", property: "width", v138: 100, kit: 104 },
    ...allow4,
  ], ["rest"]);
  assert.equal(coexistVerdict.pass, true);
  assert.equal(coexistCap.status, "raster-only");
  assert.equal(coexistCap.rectsAllowed, true);
  assert.equal(coexistCap.allowed.length, 2);
  // Undeclared +1 px fails; declared +4 px with measured +1 px (wrong size) fails.
  assert.equal(judge([mkRectCap(101)], [], ["rest"]).pass, false);
  assert.equal(judge([mkRectCap(101)], allow4, ["rest"]).pass, false);
  // Exact unrounded match: 4.000000476837158 must NOT match rectDelta: 4.
  const subMicro = parityLib.rectDeltas(
    { title: { x: 0, y: 0, width: 100, height: 20 } },
    { title: { x: 4.000000476837158, y: 0, width: 100, height: 20 } },
  );
  assert.equal(subMicro[0].delta, 4.000000476837158);
  const subMicroCap = {
    state: "rest",
    profile: profile({ width: 1440, dpr: 1.5 }),
    differences: [],
    rectDeltas: subMicro,
    pixels: { changed: 25, maxChannelDelta: 90, v138Size: "200x100", kitSize: "200x100", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual: true, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 90 },
  };
  assert.equal(judge([subMicroCap], [{ ruling: "A15 title x +4", state: "rest", part: "title", property: "x", rectDelta: 4 }], ["rest"]).pass, false);
  // Extra undeclared rect delta axis or non-rect CSS value diff (even allow-listed) fails A48.
  assert.equal(judge([mkRectCap(104, { extraDeltas: [{ part: "title", property: "height", v138: 20, kit: 21, delta: 1 }] })], allow4, ["rest"]).pass, false);
  assert.equal(judge([mkRectCap(104, { extraDiffs: [{ part: "title", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" }] })], [
    ...allow4,
    { ruling: "color diff", state: "rest", part: "title", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" },
  ], ["rest"]).pass, false);
  // x/y-only rect delta (valuesEqual: true) passes at fractional DPR.
  const xyCap = {
    state: "rest",
    profile: profile({ width: 1440, dpr: 1.25 }),
    differences: [],
    rectDeltas: [{ part: "title", property: "x", v138: 10, kit: 14, delta: 4 }],
    pixels: { changed: 25, maxChannelDelta: 90, v138Size: "200x100", kitSize: "200x100", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual: true, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 90 },
  };
  assert.equal(judge([xyCap], [{ ruling: "A15 title x +4", state: "rest", part: "title", property: "x", rectDelta: 4 }], ["rest"]).pass, true);
  assert.equal(xyCap.status, "raster-only");
  // Integer DPR (with or without changed pixels) NEVER uses rectDelta; DPR-1-only exact run does not mark fractional rectDelta stale.
  assert.equal(judge([mkRectCap(104, { dpr: 1 })], allow4, ["rest"]).pass, false);
  assert.equal(judge([mkRectCap(104, { dpr: 1, changed: 0 })], allow4, ["rest"]).pass, false);
  const dpr1Exact = capture("rest", []);
  assert.equal(judge([dpr1Exact], allow4, ["rest"]).pass, true);
  // Pixel-pinned capture (> 1% changed, not A48) CANNOT borrow rectDelta as an ordinary width value allowance.
  const pinnedOver1Pct = mkRectCap(104, { dpr: 1.5, changed: 201, v138Size: "200x100", kitSize: "200x100" });
  const pinAllow = [
    ...allow4,
    { ruling: "pin", state: "rest", pixels: { "w1440-dpr1.5-s1": { v138Size: "200x100", kitSize: "200x100", kitSha256: "2".repeat(64), changed: 201 } } },
  ];
  assert.equal(judge([pinnedOver1Pct], pinAllow, ["rest"]).pass, false);
  // validateComponent validates rectDelta entries strictly.
  const okSpec = field();
  okSpec.allow = [{ ruling: "A56", state: "help", part: "label", property: "width", rectDelta: 4 }];
  validateComponent(okSpec, "j3field");
  for (const badAllow of [
    [{ ruling: "zero", part: "label", property: "width", rectDelta: 0 }],
    [{ ruling: "bad prop", part: "label", property: "color", rectDelta: 4 }],
    [{ ruling: "mix val", part: "label", property: "width", v138: 10, kit: 14, rectDelta: 4 }],
    [{ ruling: "mix pix", part: "label", property: "width", pixels: { "w1440-dpr1-s1": pin() }, rectDelta: 4 }],
    [{ ruling: "no part", property: "width", rectDelta: 4 }],
    [{ ruling: "str", part: "label", property: "width", rectDelta: "4" }],
    [{ ruling: "int dpr", part: "label", property: "width", dpr: 1, rectDelta: 4 }],
    [{ ruling: "array part", part: ["label"], property: "width", rectDelta: 4 }],
    [{ ruling: "proto part", part: "constructor", property: "width", rectDelta: 4 }],
    [{ ruling: "array state", state: ["help"], part: "label", property: "width", rectDelta: 4 }],
    [{ ruling: "proto state", state: "constructor", part: "label", property: "width", rectDelta: 4 }],
    [{ ruling: "bad width", width: 999, part: "label", property: "width", rectDelta: 4 }],
    [{ ruling: "bad scale", scale: 3, part: "label", property: "width", rectDelta: 4 }],
    [{ ruling: "bad touch", touch: true, width: 1440, part: "label", property: "width", rectDelta: 4 }],
  ]) {
    const broken = field();
    broken.allow = badAllow;
    assert.throws(() => validateComponent(broken, "j3field"), Refusal, JSON.stringify(badAllow));
  }
  // Saved A59 baselines: valid round-trip (including a part named "crop") passes; contradictory geometry is refused.
  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-a59-prev-"));
  const validRectRow = (over = {}) => ({
    state: "rest",
    status: "raster-only",
    rasterOnly: true,
    rectsAllowed: true,
    pass: true,
    profile: "w1440-dpr1.5-s1",
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
    unexpected: [],
    allowed: [
      { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
      { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
    ],
    pixels: { changed: 40, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 120 },
    facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 120 },
    ...over,
  });
  try {
    const okFile = path.join(prevRoot, "ok.json");
    writeFileSync(okFile, JSON.stringify({ component: "j3list", environment: { browser: "136.0.7103.25" }, captures: [validRectRow()] }));
    assert.equal(parityLib.loadPreviousSummary(okFile).captures.length, 1);
    const cropPartFile = path.join(prevRoot, "crop-part.json");
    writeFileSync(cropPartFile, JSON.stringify({
      component: "j3thumb",
      environment: { browser: "136.0.7103.25" },
      captures: [validRectRow({
        differences: [],
        rectDeltas: [{ part: "crop", property: "x", v138: 0, kit: 4, delta: 4 }],
        allowed: [{ part: "crop", property: "rect.x", v138: 0, kit: 4, delta: 4, ruling: "A15" }],
        facts: { valuesEqual: true, rectsEqual: false, rectDifferences: ["crop"], maxChannelDelta: 120 },
      })],
    }));
    assert.equal(parityLib.loadPreviousSummary(cropPartFile).captures.length, 1);
    for (const [tag, badRow] of [
      ["missing-endpoints", validRectRow({
        rectDeltas: [{ part: "title", property: "width", delta: 4 }],
        allowed: [
          { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "title", property: "rect.width", v138: 120, kit: 124, delta: 4, ruling: "A56" },
        ],
      })],
      ["missing-width-diff", validRectRow({
        differences: [],
        allowed: [{ part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" }],
        facts: { valuesEqual: true, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 120 },
      })],
      ["rectsEqual-with-rectsAllowed", validRectRow({
        differences: [],
        allowed: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 120 },
      })],
      ["empty-rectDifferences", validRectRow({
        facts: { valuesEqual: false, rectsEqual: false, rectDifferences: [], maxChannelDelta: 120 },
      })],
      ["dup-axis", validRectRow({
        rectDeltas: [
          { part: "title", property: "width", v138: 100, kit: 104, delta: 4 },
          { part: "title", property: "width", v138: 100, kit: 104, delta: 4 },
        ],
      })],
      ["endpoint-mismatch", validRectRow({
        allowed: [
          { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "title", property: "rect.width", v138: 110, kit: 114, delta: 4, ruling: "A56" },
        ],
      })],
      ["non-boolean-rectsAllowed", validRectRow({ rectsAllowed: "yes" })],
      ["rectDeltas-without-rectsAllowed", validRectRow({
        rectsAllowed: false,
        differences: [],
        allowed: [],
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 120 },
      })],
    ]) {
      const f = path.join(prevRoot, `${tag}.json`);
      writeFileSync(f, JSON.stringify({ component: "j3list", environment: { browser: "136.0.7103.25" }, captures: [badRow] }));
      assert.throws(() => parityLib.loadPreviousSummary(f), Refusal, tag);
    }
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

// Issue #354: A54 declared one-device-pixel shift compare.
test("A54: declared 1-device-pixel shift passes at 0 changed px, 2-px shift and overlapping conflicts fail with counts, and report lists shifted compares (#354)", () => {
  assert.equal(typeof parityLib.diffShiftedImages, "function");
  assert.equal(typeof parityLib.summarizeShiftCompares, "function");

  // Fabricate a 16x16 dark image with a white 4x4 block at (6, 6)..(9, 9).
  const makeBoxPng = (bx, by, { width = 16, height = 16, tweakPixel = null } = {}) => {
    const img = new PNG({ width, height });
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const inside = x >= bx && x < bx + 4 && y >= by && y < by + 4;
        const c = inside ? 255 : 18;
        img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c; img.data[i + 3] = 255;
      }
    }
    if (tweakPixel) {
      const i = (tweakPixel.y * width + tweakPixel.x) * 4;
      img.data[i] = tweakPixel.r;
    }
    return PNG.sync.write(img);
  };

  const basePng = makeBoxPng(6, 6);
  const shift1Down = makeBoxPng(6, 7);
  const shift1Right = makeBoxPng(7, 6);
  const shift2Down = makeBoxPng(6, 8);
  const shift1DownPlus1Channel = makeBoxPng(6, 7, { tweakPixel: { x: 6, y: 7, r: 254 } });
  const widerPng = makeBoxPng(6, 7, { width: 17, height: 16 });

  // Direct diffShiftedImages checks: exact 0 changed for 1-px shift; non-zero for 2-px shift, wrong direction, 1-channel diff (no tolerance), and size mismatch.
  const okDown = parityLib.diffShiftedImages(basePng, shift1Down, { dx: 0, dy: 1 });
  assert.equal(okDown.changed, 0);
  assert.equal(okDown.maxChannelDelta, 0);
  assert.equal(okDown.comparedPixels, 16 * 15);
  assert.equal(okDown.sizeMismatch, false);

  const okRight = parityLib.diffShiftedImages(basePng, shift1Right, { dx: 1, dy: 0 });
  assert.equal(okRight.changed, 0);

  const fail2Down = parityLib.diffShiftedImages(basePng, shift2Down, { dx: 0, dy: 1 });
  assert.equal(fail2Down.changed > 0, true);
  assert.equal(fail2Down.maxChannelDelta, 237);

  const failNoTolerance = parityLib.diffShiftedImages(basePng, shift1DownPlus1Channel, { dx: 0, dy: 1 });
  assert.equal(failNoTolerance.changed, 1);
  assert.equal(failNoTolerance.maxChannelDelta, 1);

  const failSize = parityLib.diffShiftedImages(basePng, widerPng, { dx: 0, dy: 1 });
  assert.equal(failSize.sizeMismatch, true);
  assert.equal(failSize.comparedPixels, 0);
  assert.equal(failSize.changed, null);
  assert.equal(failSize.maxChannelDelta, null);

  // Invalid shifts (2 px, diagonal, zero, float, symbol/non-enumerable keys, getters) are refused by diffShiftedImages.
  const getterShift = { dx: 0 };
  let reads = 0;
  Object.defineProperty(getterShift, "dy", { enumerable: true, get: () => (++reads <= 2 ? 1 : 2) });
  const symShift = { dx: 0, dy: 1, [Symbol("extra")]: true };
  const hiddenShift = { dx: 0, dy: 1 };
  Object.defineProperty(hiddenShift, "extra", { enumerable: false, value: 1 });
  for (const badShift of [{ dx: 0, dy: 2 }, { dx: -2, dy: 0 }, { dx: 1, dy: 1 }, { dx: 0, dy: 0 }, { dx: 0.5, dy: 0 }, getterShift, symShift, hiddenShift]) {
    assert.throws(() => parityLib.diffShiftedImages(basePng, shift1Down, badShift), Refusal, "bad shift refused");
  }
  assert.equal(reads, 0);

  // Judge + summaryMarkdown: 1-px shift passes and report lists it; 2-px shift fails with both unshifted and shifted counts.
  const mkShiftCap = ({ state = "examples", width = 1440, dpr = 1.5, scale = 2, changed = 8, valuesEqual = true, rectsEqual = true, v138Size = "16x16", kitSize = "16x16" } = {}) => ({
    state,
    profile: profile({ width, dpr, scale }),
    differences: valuesEqual ? [] : [{ part: "root", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" }],
    pixels: { changed, maxChannelDelta: 237, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual, rectsEqual, rectDifferences: rectsEqual ? [] : ["root"], maxChannelDelta: 237 },
  });
  const allowDown = [{ ruling: "A54 scroll-layer 1 px shift", state: "examples", dpr: 1.5, scale: 2, shift: { dx: 0, dy: 1 } }];

  const passCap = mkShiftCap();
  const passVerdict = judge([passCap], allowDown, ["examples"], { images: new Map([[passCap, { v138: basePng, kit: shift1Down }]]) });
  assert.equal(passVerdict.pass, true);
  assert.equal(passCap.status, "pass");
  assert.equal(passCap.rasterOnly, false);
  assert.deepEqual(passCap.shifted, { dx: 0, dy: 1, ruling: "A54 scroll-layer 1 px shift", unshiftedChanged: 8, shiftedChanged: 0, comparedPixels: 240 });
  const mdPass = summaryMarkdown({
    component: { id: "j3sidebarnav", kit: { component: "J3SidebarNav" }, route: "/components/j3sidebarnav/", v138: { hash: "j3sidebarnav" }, states: { examples: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3sidebarnav", "--dpr", "1.5", "--scale", "2"]),
    states: ["examples"],
    captures: [passCap],
    verdict: passVerdict,
    browser: "136.0.7103.25",
  });
  assert.match(mdPass, /crop shift \(dx=0, dy=\+1\) \(A54 scroll-layer 1 px shift\)/);
  assert.match(mdPass, /## Shifted compares \(A54\)/);
  assert.match(mdPass, /\| examples \| w1440-dpr1\.5-s2 \| \(0, \+1\) \| 8 \| 0 \| A54 scroll-layer 1 px shift \| pass \|/);

  // 2-pixel shifted image fails a 1-pixel shift allowance with BOTH unshifted and shifted counts reported (never falls back to A48 raster-only).
  const fail2Cap = mkShiftCap({ changed: 16 });
  const fail2Verdict = judge([fail2Cap], allowDown, ["examples"], { images: new Map([[fail2Cap, { v138: basePng, kit: shift2Down }]]) });
  assert.equal(fail2Verdict.pass, false);
  assert.equal(fail2Cap.status, "FAIL");
  assert.equal(fail2Cap.rasterOnly, false);
  const mdFail = summaryMarkdown({
    component: { id: "j3sidebarnav", kit: { component: "J3SidebarNav" }, route: "/components/j3sidebarnav/", v138: { hash: "j3sidebarnav" }, states: { examples: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3sidebarnav", "--dpr", "1.5", "--scale", "2"]),
    states: ["examples"],
    captures: [fail2Cap],
    verdict: fail2Verdict,
    browser: "136.0.7103.25",
  });
  assert.match(mdFail, /after shift \(dx=0, dy=\+1\): 8 changed/);
  assert.match(mdFail, /\| examples \| w1440-dpr1\.5-s2 \| \(0, \+1\) \| 16 \| 8 \| A54 scroll-layer 1 px shift \| FAIL \|/);

  // Zero tolerance: even 1 pixel with maxChannelDelta 1 after shift fails.
  const failTolCap = mkShiftCap({ changed: 8 });
  assert.equal(judge([failTolCap], allowDown, ["examples"], { images: new Map([[failTolCap, { v138: basePng, kit: shift1DownPlus1Channel }]]) }).pass, false);

  // Shift never masks a CSS value difference or DOM rect difference.
  const failRectCap = mkShiftCap({ rectsEqual: false });
  assert.equal(judge([failRectCap], allowDown, ["examples"], { images: new Map([[failRectCap, { v138: basePng, kit: shift1Down }]]) }).pass, false);
  const failValCap = mkShiftCap({ valuesEqual: false });
  assert.equal(judge([failValCap], [
    ...allowDown,
    { ruling: "color", state: "examples", part: "root", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" },
  ], ["examples"], { images: new Map([[failValCap, { v138: basePng, kit: shift1Down }]]) }).pass, false);

  // Stale shift entry fails when matching capture ran with 0 changed pixels, even when another in-scope capture passed (#354 a1.1).
  const zeroCap = { ...mkShiftCap({ width: 1280, changed: 0 }), pixels: { changed: 0, maxChannelDelta: 0, v138Size: "16x16", kitSize: "16x16" } };
  assert.equal(judge([zeroCap], allowDown, ["examples"]).pass, false);
  const pass1440 = mkShiftCap({ width: 1440 });
  const mixedZeroVerdict = judge([pass1440, zeroCap], allowDown, ["examples"], { images: new Map([[pass1440, { v138: basePng, kit: shift1Down }]]) });
  assert.equal(mixedZeroVerdict.pass, false);
  assert.equal(mixedZeroVerdict.problems.some(p => p.includes("w1280-dpr1.5-s2")), true);
  const dpr1Cap = { ...mkShiftCap({ dpr: 1, scale: 1, changed: 0 }), pixels: { changed: 0, maxChannelDelta: 0, v138Size: "16x16", kitSize: "16x16" } };
  assert.equal(judge([dpr1Cap], allowDown, ["examples"]).pass, true);

  // A matching pixel pin cannot bypass a declared shift entry in the same scope (#354 a1.1).
  const p1440 = mkShiftCap({ width: 1440 });
  const p1280 = mkShiftCap({ width: 1280, changed: 16 });
  const bypassVerdict = judge([p1440, p1280], [
    ...allowDown,
    { ruling: "exact pin", state: "examples", pixels: { "w1280-dpr1.5-s2": { v138Size: "16x16", kitSize: "16x16", kitSha256: "2".repeat(64), changed: 16 } } },
  ], ["examples"], { images: new Map([[p1440, { v138: basePng, kit: shift1Down }], [p1280, { v138: basePng, kit: shift2Down }]]) });
  assert.equal(bypassVerdict.pass, false);
  assert.equal(p1280.status, "FAIL");
  assert.equal(p1280.shiftAttempts.length, 1);

  // Re-judging a reused capture with updated PNGs never reuses stale shiftResults (#354 a1.2).
  const reusedCap = mkShiftCap();
  assert.equal(judge([reusedCap], allowDown, ["examples"], { images: new Map([[reusedCap, { v138: basePng, kit: shift1Down }]]) }).pass, true);
  reusedCap.pixels = { ...reusedCap.pixels, changed: 16, kitSha256: "3".repeat(64) };
  assert.equal(judge([reusedCap], allowDown, ["examples"], { images: new Map([[reusedCap, { v138: basePng, kit: shift2Down }]]) }).pass, false);

  // Overlapping shift declarations in the same scope must ALL pass on every covered capture, in any declaration order (#354 a2.1).
  const down1440 = { ruling: "A54 down 1440", state: "examples", width: 1440, dpr: 1.5, scale: 2, shift: { dx: 0, dy: 1 } };
  const rightBoth = { ruling: "A54 right both", state: "examples", dpr: 1.5, scale: 2, shift: { dx: 1, dy: 0 } };
  for (const order of [[down1440, rightBoth], [rightBoth, down1440]]) {
    const c1440 = mkShiftCap({ width: 1440 });
    const c1280 = mkShiftCap({ width: 1280 });
    const overlapVerdict = judge([c1440, c1280], order, ["examples"], {
      images: new Map([[c1440, { v138: basePng, kit: shift1Down }], [c1280, { v138: basePng, kit: shift1Right }]]),
    });
    assert.equal(overlapVerdict.pass, false);
    assert.equal(c1440.status, "FAIL");
    assert.equal(c1440.shiftAttempts.length, 2);
    assert.equal(c1440.shiftAttempts.some(a => a.dx === 1 && a.dy === 0 && a.pass === false && a.shiftedChanged > 0), true);
  }

  // Not-comparable crop inside a shift scope is always refused, even when another state in scope passed (#354 a1.4).
  const scopeAll = [{ ruling: "A54 all states", width: 412, dpr: 1.5, scale: 2, shift: { dx: 0, dy: 1 } }];
  const ok412 = mkShiftCap({ state: "a", width: 412 });
  const overflow412 = {
    state: "b",
    profile: profile({ width: 412, dpr: 1.5, scale: 2 }),
    notComparable: new parityLib.CropOverflow("v138", parityLib.cropBox({ x: 0, y: 0, width: 412, height: 1200 }, { width: 412, height: 900 }, 0)),
    differences: [],
    pixels: { changed: 0 },
  };
  const notCompVerdict = judge([ok412, overflow412], scopeAll, ["a", "b"], { images: new Map([[ok412, { v138: basePng, kit: shift1Down }]]) });
  assert.equal(notCompVerdict.pass, false);
  assert.equal(notCompVerdict.problems.some(p => p.includes("Cannot shift-compare a not-comparable capture") && p.includes("b w412-dpr1.5-s2")), true);

  // validateComponent validates shift entries strictly (including symbols, non-enumerable keys, getters).
  const okSpec = field();
  okSpec.allow = [{ ruling: "A54 shift", state: "help", dpr: 1.5, scale: 2, shift: { dx: 0, dy: 1 } }];
  validateComponent(okSpec, "j3field");
  const entryGetter = { ruling: "entry getter" };
  Object.defineProperty(entryGetter, "shift", { enumerable: true, get: () => ({ dx: 0, dy: 1 }) });
  for (const badAllow of [
    [{ ruling: "2px y", shift: { dx: 0, dy: 2 } }],
    [{ ruling: "2px x", shift: { dx: -2, dy: 0 } }],
    [{ ruling: "diag", shift: { dx: 1, dy: 1 } }],
    [{ ruling: "zero", shift: { dx: 0, dy: 0 } }],
    [{ ruling: "float", shift: { dx: 0, dy: 0.5 } }],
    [{ ruling: "extra key", shift: { dx: 0, dy: 1, dz: 0 } }],
    [{ ruling: "sym key", shift: symShift }],
    [{ ruling: "hidden key", shift: hiddenShift }],
    [{ ruling: "getter dy", shift: getterShift }],
    [entryGetter],
    [{ ruling: "null", shift: null }],
    [{ ruling: "mix pix", shift: { dx: 0, dy: 1 }, pixels: { "w1440-dpr1-s1": pin() } }],
    [{ ruling: "mix part", part: "label", property: "width", shift: { dx: 0, dy: 1 } }],
    [{ ruling: "mix rectDelta", part: "label", property: "width", rectDelta: 4, shift: { dx: 0, dy: 1 } }],
    [{ ruling: "bad dpr", dpr: 3, shift: { dx: 0, dy: 1 } }],
    [{ ruling: "bad width", width: 999, shift: { dx: 0, dy: 1 } }],
    [{ ruling: "bad touch", touch: true, width: 1440, shift: { dx: 0, dy: 1 } }],
  ]) {
    const broken = field();
    broken.allow = badAllow;
    assert.throws(() => validateComponent(broken, "j3field"), Refusal, "bad allow refused");
  }
});

// Issue #395: A59(b) preserve v1.38 scrollWidth/scrollHeight on #parity-content at scrollTop === 0.
test("A59(b): scrollerContentSize preserves v1.38 scrollWidth/scrollHeight at scrollTop 0 so kit composites like v1.38 (#395)", () => {
  assert.equal(typeof parityLib.scrollerContentSize, "function");
  // Scrollable v1.38 viewport at scrollTop 0 keeps full scrollHeight (> clientHeight) instead of collapsing to height.
  assert.deepEqual(
    parityLib.scrollerContentSize({ width: 1000, height: 860, top: 0, left: 0, scrollWidth: 1000, scrollHeight: 4776 }),
    { width: 1000, height: 4776 },
  );
  // Horizontal-only scroller at scrollLeft 0 keeps full scrollWidth (> clientWidth).
  assert.deepEqual(
    parityLib.scrollerContentSize({ width: 1000, height: 860, top: 0, left: 0, scrollWidth: 1600, scrollHeight: 860 }),
    { width: 1600, height: 860 },
  );
  // Legacy box without scrollWidth/scrollHeight falls back to left + width and top + height.
  assert.deepEqual(
    parityLib.scrollerContentSize({ width: 784, height: 860, top: 38, left: 0 }),
    { width: 784, height: 898 },
  );
  // Non-finite or negative values never produce NaN or negative sizes.
  assert.deepEqual(
    parityLib.scrollerContentSize({ width: 412, height: 860, top: Number.NaN, left: 0, scrollWidth: -10, scrollHeight: Infinity }),
    { width: 412, height: 860 },
  );
});

// Issue #423 + Analyst A77: J3Segmented parity fixture propagates v1.38 state-card width and pins the 4 exact w1024-dpr2-s2 glyph-edge pixels.
test("j3segmented parity fixture sets kit.width container and exact A77 glyph-edge pins (#423)", async () => {
  const segmented = await loadComponent("j3segmented");
  assert.equal(segmented.kit.width, "container");
  validateComponent(segmented, "j3segmented", { strictAllowances: true });
  assert.equal(segmented.allow.length, 4);
  const expectedStates = ["default", "hover", "pressed", "focus"];
  assert.deepEqual(segmented.allow.map(e => e.state), expectedStates);
  for (const entry of segmented.allow) {
    assert.equal(entry.removalTrigger, "permanent");
    assert.equal(entry.cause, "Skia glyph antialiasing at integer DPR");
    assert.deepEqual(Object.keys(entry.pixels), ["w1024-dpr2-s2"]);
    const pin = entry.pixels["w1024-dpr2-s2"];
    assert.equal(pin.changed, 1);
    assert.equal(pin.maxChannelDelta, 37);
    const exactCap = {
      state: entry.state,
      inventory: segmented.states[entry.state].inventory,
      profile: { width: 1024, touch: false, dpr: 2, scale: 2 },
      differences: [],
      pixels: { ...pin },
      facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 37 },
    };
    const passVerdict = judge([exactCap], [entry], [entry.state]);
    assert.equal(passVerdict.pass, true, `${entry.state} exact pin passes`);
    // Any other count, SHA, delta, or value/rect mismatch must fail.
    for (const mutated of [
      { ...exactCap, pixels: { ...pin, changed: 2 } },
      { ...exactCap, pixels: { ...pin, maxChannelDelta: 38 }, facts: { ...exactCap.facts, maxChannelDelta: 38 } },
      { ...exactCap, pixels: { ...pin, kitSha256: "0".repeat(64) } },
      { ...exactCap, pixels: { ...pin, v138Sha256: "f".repeat(64) } },
      { ...exactCap, facts: { ...exactCap.facts, rectsEqual: false, rectDifferences: ["firstText"] } },
    ]) {
      const failVerdict = judge([mutated], [entry], [entry.state]);
      assert.equal(failVerdict.pass, false, `${entry.state} mutated capture must fail`);
    }
  }
});

test("stale-value checks respect exercised profile scopes while preserving exact match and stale detection (#284 a4.5)", () => {
  const allow = [
    { ruling: "scale 0.8 back line-height", scale: 0.8, part: "back", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { ruling: "scale 1 back line-height", scale: 1, part: "back", property: "line-height", v138: "18px", kit: "22px" },
    { ruling: "scale 2 back line-height", scale: 2, part: "back", property: "line-height", v138: "36px", kit: "44px" },
    { ruling: "narrow touch root height", width: 412, touch: true, dpr: 2, scale: 1, part: "root", property: "height", v138: 124, kit: 132 },
  ];
  const s1Diff = { part: "back", property: "line-height", v138: "18px", kit: "22px" };
  const s1Cap = width => ({
    state: "first",
    profile: { width, touch: false, dpr: 1, scale: 1 },
    differences: [s1Diff],
    pixels: { changed: 0, v138Size: "8x8", kitSize: "8x8" },
  });

  // Default scale-1 run exercises only the scale-1 entry; unexercised scale 0.8, scale 2, and touch/dpr2 entries are not stale.
  let verdict = judge([1440, 1280, 1024, 412].map(s1Cap), allow, ["first"]);
  assert.equal(verdict.pass, true, verdict.problems.join("; "));
  assert.deepEqual(verdict.problems, []);

  // An exercised entry whose profile ran still fails as stale when it matches no difference.
  verdict = judge([{ ...s1Cap(1440), differences: [] }], allow, ["first"]);
  assert.equal(verdict.pass, false);
  assert.deepEqual(verdict.problems, ['Stale allow-list entry: "scale 1 back line-height" matched no difference']);

  // An exercised entry still rejects wrong values.
  verdict = judge([{ ...s1Cap(1440), differences: [{ part: "back", property: "line-height", v138: "18px", kit: "24px" }] }], allow, ["first"]);
  assert.equal(verdict.pass, false);

  // When scale 2 runs without its expected difference, the scale-2 entry IS caught as stale.
  const s2NoDiff = {
    state: "first",
    profile: { width: 1440, touch: false, dpr: 1, scale: 2 },
    differences: [],
    pixels: { changed: 0, v138Size: "8x8", kitSize: "8x8" },
  };
  verdict = judge([s1Cap(1440), s2NoDiff], allow, ["first"]);
  assert.equal(verdict.pass, false);
  assert.deepEqual(verdict.problems, ['Stale allow-list entry: "scale 2 back line-height" matched no difference']);
});

// Issue #426: Analyst A74 / decision D-076 delta-1 raster-only at integer DPR (1, 2).
test("A74 (D-076): integer-DPR delta-1 raster-only enforces values/rects equality, maxChannelDelta===1, 1%/2000 caps, A48.4 reporting, and keeps A48 unchanged (#426)", () => {
  const mk = ({
    dpr = 1,
    changed = 12,
    v138Size = "200x100",
    kitSize = "200x100",
    maxChannelDelta = 1,
    valuesEqual = true,
    rectsEqual = true,
    differences = [],
    scrollLayer,
    state = "rest",
    width: w = 1440,
  } = {}) => ({
    state,
    ...(scrollLayer !== undefined ? { scrollLayer } : {}),
    profile: profile({ width: w, dpr }),
    differences,
    pixels: { changed, maxChannelDelta, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) },
    facts: { valuesEqual, rectsEqual, rectDifferences: rectsEqual ? [] : ["root"], maxChannelDelta },
  });

  // (1) Integer DPR 1 and 2 with maxChannelDelta === 1, clean values/rects, <= 1% and <= 2,000 px pass as raster-only.
  for (const dpr of [1, 2]) {
    const atOnePct = mk({ dpr, changed: 200, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 1 }); // 200/20000 = 1%
    const v1 = judge([atOnePct], [], ["rest"]);
    assert.equal(v1.pass, true, `dpr ${dpr} at 1% delta 1`);
    assert.equal(atOnePct.status, "raster-only");
    assert.equal(atOnePct.rasterOnly, true);

    const at2000 = mk({ dpr, changed: 2000, v138Size: "1000x1000", kitSize: "1000x1000", maxChannelDelta: 1 }); // 0.2%, 2000 px
    const v2 = judge([at2000], [], ["rest"]);
    assert.equal(v2.pass, true, `dpr ${dpr} at 2000 px delta 1`);
    assert.equal(at2000.status, "raster-only");
  }

  // (2) Delta >= 2 at integer DPR does NOT pass as raster-only; explicit A26.2 pin still matches delta 2.
  for (const dpr of [1, 2]) {
    for (const delta of [2, 3]) {
      const c = mk({ dpr, changed: 1, maxChannelDelta: delta });
      const v = judge([c], [], ["rest"]);
      assert.equal(v.pass, false, `dpr ${dpr} delta ${delta} must fail`);
      assert.equal(c.status, "FAIL");
    }
  }
  const pinnedDelta2 = mk({ dpr: 1, changed: 4, maxChannelDelta: 2 });
  const pinVerdict = judge(
    [pinnedDelta2],
    [{ ruling: "A26.2 delta-2 pin", state: "rest", pixels: { "w1440-dpr1-s1": { v138Size: "200x100", kitSize: "200x100", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 4, maxChannelDelta: 2 } } }],
    ["rest"],
  );
  assert.equal(pinVerdict.pass, true);
  assert.equal(pinnedDelta2.status, "pass");

  // (3) Values or rects differing at integer DPR fail even with delta 1 (and A59a rectsAllowed never applies at integer DPR).
  const badVal = mk({ dpr: 1, changed: 1, maxChannelDelta: 1, valuesEqual: false, differences: [width(100, 102)] });
  assert.equal(judge([badVal], [{ ruling: "test", state: "rest", part: "root", property: "width", v138: 100, kit: 102 }], ["rest"]).pass, false);
  const badRect = mk({ dpr: 2, changed: 1, maxChannelDelta: 1, rectsEqual: false });
  assert.equal(judge([badRect], [], ["rest"]).pass, false);
  assert.equal(parityLib.isRasterOnly({ ...mk({ dpr: 1, changed: 1, maxChannelDelta: 1, rectsEqual: false }), rectsAllowed: true }), false);

  // (4) Cap boundaries: 2,001 px fails (even with scrollLayer: true) and >1% (201/20000) fails.
  assert.equal(judge([mk({ dpr: 1, changed: 2001, v138Size: "1000x1000", kitSize: "1000x1000", maxChannelDelta: 1 })], [], ["rest"]).pass, false);
  assert.equal(judge([mk({ dpr: 1, changed: 2001, v138Size: "1000x1000", kitSize: "1000x1000", maxChannelDelta: 1, scrollLayer: true })], [], ["rest"]).pass, false);
  assert.equal(judge([mk({ dpr: 2, changed: 201, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 1 })], [], ["rest"]).pass, false);
  // Size mismatch (nonOverlap > 0) never qualifies at integer DPR.
  assert.equal(parityLib.isRasterOnly(mk({ dpr: 1, changed: 100, v138Size: "199x100", kitSize: "200x100", maxChannelDelta: 1 })), false);

  // (5) Non-integer DPR A48 remains unchanged (delta up to 255 and scrollLayer > 2,000 px still pass).
  const fracHighDelta = mk({ dpr: 1.5, changed: 50, maxChannelDelta: 255 });
  assert.equal(judge([fracHighDelta], [], ["rest"]).pass, true);
  assert.equal(fracHighDelta.status, "raster-only");
  const fracScroll = mk({ dpr: 1.25, changed: 3112, v138Size: "800x500", kitSize: "800x500", maxChannelDelta: 180, scrollLayer: true });
  assert.equal(judge([fracScroll], [], ["rest"]).pass, true);
  assert.equal(fracScroll.status, "raster-only");

  // (6) A48.4 reporting and saved --previous baseline validation accept integer-DPR delta-1 rows and reject delta-2 / >2000.
  const intCap = mk({ state: "rest", dpr: 1, width: 1440, changed: 9, maxChannelDelta: 1 });
  const intVerdict = judge([intCap], [], ["rest"]);
  assert.equal(intVerdict.pass, true);
  const previousInt = {
    component: "j3radiogroup",
    environment: { browser: "136.0.7103.25" },
    captures: [
      {
        state: "rest",
        profile: "w1440-dpr1-s1",
        status: "raster-only",
        rasterOnly: true,
        pass: true,
        differences: [],
        unexpected: [],
        allowed: [],
        pixels: { changed: 5, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 1 },
        facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 1 },
      },
    ],
  };
  const md = summaryMarkdown({
    component: { id: "j3radiogroup", kit: { component: "J3RadioGroup" }, route: "/components/j3radiogroup/", v138: { hash: "j3radiogroup" }, states: { rest: {} } },
    options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3radiogroup", "--previous", "/tmp/prev.json"]),
    states: ["rest"],
    captures: [intCap],
    verdict: intVerdict,
    browser: "136.0.7103.25",
    previous: previousInt,
  });
  assert.match(md, /\| raster-only \|/);
  assert.match(md, new RegExp(`9 changed.*max channel delta 1.*v1\\.38 sha256 ${"1".repeat(64)}.*kit sha256 ${"2".repeat(64)}`));
  assert.match(md, /j3radiogroup: 1 raster-only capture \(9 changed px\); vs previous Chromium 136\.0\.7103\.25: 0 captures, \+4 changed px/);

  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-a74-"));
  try {
    const okFile = path.join(prevRoot, "ok.json");
    writeFileSync(okFile, JSON.stringify(previousInt));
    assert.equal(parityLib.loadPreviousSummary(okFile).captures[0].pixels.changed, 5);
    const badDelta2 = path.join(prevRoot, "bad-delta2.json");
    writeFileSync(badDelta2, JSON.stringify({
      ...previousInt,
      captures: [{ ...previousInt.captures[0], pixels: { changed: 5, v138Size: "200x100", kitSize: "200x100", maxChannelDelta: 2 }, facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 2 } }],
    }));
    assert.throws(() => parityLib.loadPreviousSummary(badDelta2), Refusal);
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

// Analyst A117 #4 + A116 #4 (#451): narrow valuesEqual handling for A48 / D-076 / A54 gates only.
test("A117 #4: A48, D-076, and A54 ignore a value difference only when a ruled value-only allowance names exact part, property, both values, and an A-number (#451)", () => {
  // Exercise the real J3DataTable CLI measurement inputs (A113/A50.1/A53/A82 root line-height from parity.mjs's measured PROPERTIES).
  const measuredRoot = lineHeight => ({
    root: {
      width: 380,
      height: 180,
      "outline-style": "none",
      "outline-width": "0px",
      "outline-color": "rgb(0, 0, 0)",
      "outline-offset": "0px",
      "font-family": '"Hack Nerd Font"',
      "font-size": "15.6px",
      "line-height": lineHeight,
      color: "rgb(200, 200, 200)",
      "font-face": "Hack Nerd Font",
    },
  });
  const measuredRects = { root: { x: 0, y: 0, width: 380, height: 180 } };
  const lineHeightDiffs = compareValues(measuredRoot("27.04px"), measuredRoot("23.4px"));
  assert.deepEqual(lineHeightDiffs, [{ part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" }]);
  const lineHeightDiff = lineHeightDiffs[0];
  const exactAllow = {
    id: "a113-root-line-height-s1-3",
    ruling: "Analyst A113 (A50.1 / A53 / A82): v1.38 .j3-prose leaks 1.6 line-height onto .j3-data-table",
    cause: "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-data-table (docs page context, not component).",
    removalTrigger: "permanent",
    state: "rest",
    scale: 1.3,
    part: "root",
    property: "line-height",
    v138: "27.04px",
    kit: "23.4px",
  };
  const mkCap = ({
    dpr = 1,
    width: w = 412,
    touch = true,
    scale = 1.3,
    changed = 18,
    v138Size = "400x200",
    kitSize = "400x200",
    maxChannelDelta = 1,
    differences = lineHeightDiffs,
    v138Rects = measuredRects,
    kitRects = measuredRects,
    valuesEqual,
    rectsEqual,
    rectDeltas,
    state = "rest",
  } = {}) => {
    const pixels = { changed, maxChannelDelta, v138Size, kitSize, v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64) };
    const facts = captureFacts(differences, v138Rects, kitRects, pixels);
    if (valuesEqual !== undefined) facts.valuesEqual = valuesEqual;
    if (rectsEqual !== undefined) {
      facts.rectsEqual = rectsEqual;
      facts.rectDifferences = rectsEqual ? [] : ["title"];
    }
    return {
      state,
      profile: profile({ width: w, touch, dpr, scale }),
      differences,
      ...(rectDeltas ? { rectDeltas } : {}),
      pixels,
      facts,
    };
  };

  // (1) D-076 integer DPR (including the exact j3datatable w412-touch-dpr1-s1.3 scenario from A117 #4) passes as raster-only
  // while keeping raw facts.valuesEqual === false and reporting the ruled value difference honestly.
  for (const cfg of [
    { dpr: 1, width: 412, touch: true, scale: 1.3 },
    { dpr: 2, width: 1440, touch: false, scale: 1.3 },
  ]) {
    const cap = mkCap(cfg);
    const verdict = judge([cap], [exactAllow], ["rest"]);
    assert.equal(verdict.pass, true, `D-076 dpr ${cfg.dpr} should pass: ${verdict.problems.join("; ")}`);
    assert.equal(cap.status, "raster-only");
    assert.equal(cap.rasterOnly, true);
    assert.equal(cap.facts.valuesEqual, false, "raw facts.valuesEqual stays false");
    assert.equal(cap.allowed.length, 1);
    const md = summaryMarkdown({
      component: { id: "j3datatable", kit: { component: "J3DataTable" }, route: "/components/j3datatable/", v138: { hash: "j3datatable" }, states: { rest: {} } },
      options: parseArgs(["--v138", "a", "--out", "o", "--component", "j3datatable", "--dpr", String(cfg.dpr), "--scale", String(cfg.scale)]),
      states: ["rest"],
      captures: [cap],
      verdict,
      browser: "136.0.7103.25",
    });
    assert.match(md, /\| 1 differ \|/);
    assert.match(md, /root line-height \(Analyst A113/);
    assert.match(md, /\| raster-only \|/);
  }

  // Subsequent unruled change to the measured line-height or another measured property immediately fails the gate.
  const driftedDiffs = compareValues(measuredRoot("27.04px"), measuredRoot("24px"));
  assert.equal(judge([mkCap({ differences: driftedDiffs })], [exactAllow], ["rest"]).pass, false);
  const colorDiffs = compareValues(measuredRoot("27.04px"), { root: { ...measuredRoot("23.4px").root, color: "rgb(255, 0, 0)" } });
  assert.equal(judge([mkCap({ differences: colorDiffs })], [exactAllow], ["rest"]).pass, false);

  // Multiple exact A-number ruled value-only differences on one capture (including a part named "crop") pass when every one is covered.
  const secondDiff = { part: "crop", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" };
  const secondAllow = { ruling: "A113/A50/A82: crop part text colour", state: "rest", ...secondDiff };
  const multiCap = mkCap({ dpr: 1, differences: [lineHeightDiff, secondDiff] });
  assert.equal(judge([multiCap], [exactAllow, secondAllow], ["rest"]).pass, true);
  assert.equal(multiCap.status, "raster-only");

  // Overlapping exact rules (legacy without A-number + A-number rule) are order-independent on the raster gate (a1.7),
  // while ordinary zero-pixel and pixel-pinned captures keep declaration-order matching (a2.3).
  const legacyLineHeight = { ruling: "legacy line-height", state: "rest", part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" };
  const dpr1LineHeight = { ...exactAllow, state: undefined, dpr: 1, scale: undefined };
  for (const allowOrder of [[legacyLineHeight, dpr1LineHeight], [dpr1LineHeight, legacyLineHeight]]) {
    const restDpr1 = mkCap({ state: "rest", dpr: 1, scale: 1.3, changed: 12, maxChannelDelta: 1 });
    const hoverDpr1Zero = mkCap({ state: "hover", dpr: 1, scale: 1.3, changed: 0, maxChannelDelta: 0 });
    const restDpr2Zero = mkCap({ state: "rest", dpr: 2, scale: 1.3, changed: 0, maxChannelDelta: 0 });
    const orderVerdict = judge([restDpr1, hoverDpr1Zero, restDpr2Zero], allowOrder, ["rest", "hover"]);
    assert.equal(orderVerdict.pass, true, `order-independent raster gate should pass: ${orderVerdict.problems.join("; ")}`);
    assert.equal(restDpr1.status, "raster-only");
  }
  const legacyDpr1Override = { ruling: "legacy DPR-1 override", state: "rest", dpr: 1, scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" };
  const broadA113Rule = { ...exactAllow };
  const ordinaryDpr1 = mkCap({ state: "rest", dpr: 1, scale: 1.3, changed: 0, maxChannelDelta: 0 });
  const ordinaryDpr2 = mkCap({ state: "rest", dpr: 2, scale: 1.3, changed: 0, maxChannelDelta: 0 });
  const ordinaryVerdict = judge([ordinaryDpr1, ordinaryDpr2], [legacyDpr1Override, broadA113Rule], ["rest"]);
  assert.equal(ordinaryVerdict.pass, true, `ordinary zero-pixel matching preserves declaration order (a2.3): ${ordinaryVerdict.problems.join("; ")}`);
  assert.deepEqual(ordinaryVerdict.problems, []);
  assert.equal(ordinaryDpr1.allowed[0]?.ruling, "legacy DPR-1 override");
  // Pixel-pinned and failing captures with overlapping rules also preserve declaration order and exact stale entry (a3.3, a4.3).
  const pinnedDpr1 = mkCap({ state: "rest", dpr: 1, scale: 1.3, changed: 40, maxChannelDelta: 120 });
  const hashPinDpr1 = {
    ruling: "A116 hash pin",
    state: "rest",
    pixels: { "w412-touch-dpr1-s1.3": { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 40 } },
  };
  const pinnedOrderVerdict = judge([pinnedDpr1, ordinaryDpr2], [legacyDpr1Override, broadA113Rule, hashPinDpr1], ["rest"]);
  assert.equal(pinnedOrderVerdict.pass, true, `pixel-pinned capture preserves declaration order: ${pinnedOrderVerdict.problems.join("; ")}`);
  assert.equal(pinnedDpr1.allowed[0]?.ruling, "legacy DPR-1 override");
  const pinnedAlone = mkCap({ state: "rest", dpr: 1, scale: 1.3, changed: 40, maxChannelDelta: 120 });
  const pinnedAloneVerdict = judge([pinnedAlone], [legacyDpr1Override, broadA113Rule, hashPinDpr1], ["rest"]);
  assert.equal(pinnedAloneVerdict.pass, false);
  assert.equal(pinnedAlone.allowed[0]?.ruling, "legacy DPR-1 override");
  assert.deepEqual(pinnedAloneVerdict.stale, [broadA113Rule]);
  assert.deepEqual(pinnedAloneVerdict.problems, [`Stale allow-list entry: "${broadA113Rule.ruling}" matched no difference`]);
  const failingDpr1 = mkCap({ state: "rest", dpr: 1, scale: 1.3, changed: 40, maxChannelDelta: 2 });
  const failingOrderVerdict = judge([failingDpr1], [legacyDpr1Override, broadA113Rule], ["rest"]);
  assert.equal(failingOrderVerdict.pass, false);
  assert.equal(failingDpr1.allowed[0]?.ruling, "legacy DPR-1 override");
  assert.deepEqual(failingOrderVerdict.stale, [broadA113Rule]);
  assert.deepEqual(failingOrderVerdict.problems, [`Stale allow-list entry: "${broadA113Rule.ruling}" matched no difference`]);

  // (2) A48 fractional DPR passes both standalone and combined with A59(a) rectDelta.
  for (const dpr of [1.25, 1.5]) {
    const fracCap = mkCap({ dpr, width: 1440, touch: false, scale: 1.3, maxChannelDelta: 120, changed: 40 });
    const fracVerdict = judge([fracCap], [exactAllow], ["rest"]);
    assert.equal(fracVerdict.pass, true, `A48 dpr ${dpr} should pass`);
    assert.equal(fracCap.status, "raster-only");
  }
  const a59Cap = mkCap({
    dpr: 1.5,
    width: 1440,
    touch: false,
    scale: 1.3,
    changed: 40,
    maxChannelDelta: 120,
    rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  });
  const a59Verdict = judge([a59Cap], [
    { ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 },
    exactAllow,
  ], ["rest"]);
  assert.equal(a59Verdict.pass, true, `A59a + A117 #4 should pass: ${a59Verdict.problems.join("; ")}`);
  assert.equal(a59Cap.status, "raster-only");
  assert.equal(a59Cap.rectsAllowed, true);
  // Existing A59(a) pass with a coexisting legacy width entry (no A-number) and no extra value diff is preserved (a1.5).
  const legacyCoexistCap = mkCap({
    dpr: 1.5,
    width: 1440,
    touch: false,
    scale: 1,
    changed: 40,
    maxChannelDelta: 120,
    rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  });
  const legacyCoexistVerdict = judge([legacyCoexistCap], [
    { ruling: "Legacy exact width", state: "rest", part: "title", property: "width", v138: 100, kit: 104 },
    { ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 },
  ], ["rest"]);
  assert.equal(legacyCoexistVerdict.pass, true, `legacy A59a coexisting width entry stays green: ${legacyCoexistVerdict.problems.join("; ")}`);
  assert.equal(legacyCoexistCap.status, "raster-only");
  assert.equal(legacyCoexistCap.rectsAllowed, true);
  // A59a + loose/unruled extra value allowance still fails.
  const a59LooseCap = mkCap({
    dpr: 1.5,
    width: 1440,
    touch: false,
    scale: 1.3,
    changed: 40,
    maxChannelDelta: 120,
    rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  });
  assert.equal(judge([a59LooseCap], [
    { ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 },
    { ruling: "A113: missing kit", state: "rest", part: "root", property: "line-height", v138: "27.04px" },
  ], ["rest"]).pass, false);

  // Contradictory measured geometry (width/height value diff without a matching width/height rectDelta) fails BOTH D-076 and A59(a) (a1.3).
  const widthDiff = { part: "title", property: "width", v138: 100, kit: 104 };
  const widthAllow = { ruling: "A116 #4: width", state: "rest", ...widthDiff };
  assert.equal(judge([mkCap({ dpr: 1, differences: [widthDiff] })], [widthAllow], ["rest"]).pass, false, "D-076 rejects width diff when rectsEqual=true");
  assert.equal(judge([mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1, maxChannelDelta: 120, differences: [widthDiff] })], [widthAllow], ["rest"]).pass, false, "A48 rejects width diff when rectsEqual=true");
  const a59MismatchGeom = mkCap({
    dpr: 1.5,
    width: 1440,
    touch: false,
    scale: 1,
    changed: 40,
    maxChannelDelta: 120,
    rectsEqual: false,
    differences: [widthDiff],
    rectDeltas: [{ part: "title", property: "x", v138: 1, kit: 5, delta: 4 }],
  });
  assert.equal(judge([a59MismatchGeom], [
    { ruling: "A56 title x +4", state: "rest", part: "title", property: "x", rectDelta: 4 },
    widthAllow,
  ], ["rest"]).pass, false, "A59a rejects unmatched width diff when only title.x rectDelta is declared");

  // (3) A54 declared 1-px shift passes with an exact A-number ruled value-only allowance and rejects loose/unruled/mixed ones.
  const makeBoxPng = (bx, by) => {
    const img = new PNG({ width: 16, height: 16 });
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const i = (y * 16 + x) * 4;
        const c = x >= bx && x < bx + 4 && y >= by && y < by + 4 ? 255 : 18;
        img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c; img.data[i + 3] = 255;
      }
    }
    return PNG.sync.write(img);
  };
  const basePng = makeBoxPng(6, 6);
  const shift1Down = makeBoxPng(6, 7);
  const allowShift = { ruling: "A54 scroll-layer 1 px shift", state: "rest", dpr: 1.5, scale: 1.3, shift: { dx: 0, dy: 1 } };
  const shiftCap = mkCap({
    dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16",
  });
  const shiftVerdict = judge([shiftCap], [allowShift, exactAllow], ["rest"], {
    images: new Map([[shiftCap, { v138: basePng, kit: shift1Down }]]),
  });
  assert.equal(shiftVerdict.pass, true, `A54 + A117 #4 should pass: ${shiftVerdict.problems.join("; ")}`);
  assert.equal(shiftCap.status, "pass");
  assert.equal(shiftCap.facts.valuesEqual, false);
  assert.equal(shiftCap.allowed.length, 2);
  assert.equal(shiftCap.shifted?.shiftedChanged, 0);

  // Direct judge rejects accessor-backed scope (including throwing getters without invoking them) and mixed declarations (a1.4, a2.1, a2.2).
  const getterScopeAllow = { ruling: exactAllow.ruling, scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" };
  Object.defineProperty(getterScopeAllow, "state", { enumerable: true, get: () => "rest" });
  const throwingValueAllow = { ruling: exactAllow.ruling, scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" };
  Object.defineProperty(throwingValueAllow, "state", { enumerable: true, get() { throw new Error("scope getter must never be invoked"); } });
  const throwingShiftAllow = { ruling: allowShift.ruling, dpr: 1.5, scale: 1.3, shift: { dx: 0, dy: 1 } };
  Object.defineProperty(throwingShiftAllow, "state", { enumerable: true, get() { throw new Error("shift getter must never be invoked"); } });
  const throwingRectAllow = { ruling: "A56 title width +4", part: "title", property: "width", rectDelta: 4 };
  Object.defineProperty(throwingRectAllow, "state", { enumerable: true, get() { throw new Error("rectDelta getter must never be invoked"); } });
  assert.equal(judge([mkCap({ dpr: 1 })], [getterScopeAllow], ["rest"]).pass, false, "D-076 rejects getter state");
  assert.equal(judge([mkCap({ dpr: 1 })], [throwingValueAllow], ["rest"]).pass, false, "throwing value getter fails closed without throwing");
  assert.equal(judge([mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, maxChannelDelta: 120 })], [getterScopeAllow], ["rest"]).pass, false, "A48 rejects getter state");
  const throwShiftCap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16" });
  assert.equal(judge([throwShiftCap], [throwingShiftAllow, exactAllow], ["rest"], { images: new Map([[throwShiftCap, { v138: basePng, kit: shift1Down }]]) }).pass, false, "throwing shift getter fails closed without throwing");
  assert.equal(judge([mkCap({
    dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 40, maxChannelDelta: 120, rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  })], [throwingRectAllow, exactAllow], ["rest"]).pass, false, "throwing rectDelta getter fails closed without throwing");
  assert.equal(judge([mkCap({
    dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 40, maxChannelDelta: 120, rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  })], [
    { ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 },
    getterScopeAllow,
  ], ["rest"]).pass, false, "A59a rejects getter state on value rule");
  for (const mixedRectDelta of [
    { ruling: "A56 mixed values", state: "rest", part: "title", property: "width", rectDelta: 4, v138: 100, kit: 104 },
    { ruling: "A56 mixed named", state: "rest", part: "title", property: "width", rectDelta: 4, kind: "named" },
    {
      ruling: "A56 mixed pixels", state: "rest", part: "title", property: "width", rectDelta: 4,
      pixels: { "w1440-dpr1.5-s1.3": { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 40 } },
    },
  ]) {
    const cap = mkCap({
      dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 40, maxChannelDelta: 120, rectsEqual: false,
      differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
      rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
    });
    assert.equal(judge([cap], [mixedRectDelta, exactAllow], ["rest"]).pass, false, "A59a rejects mixed rectDelta (including rectDelta+pixels)");
  }
  // Mixed pixels: false on a legacy width rule cannot pass A59(a) as plain legacy evidence (a2.2).
  const mixedPixelsFalseA59 = mkCap({
    dpr: 1.5, width: 1440, touch: false, scale: 1, changed: 40, maxChannelDelta: 120, rectsEqual: false,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
  });
  assert.equal(judge([mixedPixelsFalseA59], [
    { ruling: "Legacy exact width", state: "rest", part: "title", property: "width", v138: 100, kit: 104, pixels: false },
    { ruling: "A56 title width +4", state: "rest", part: "title", property: "width", rectDelta: 4 },
  ], ["rest"]).pass, false, "A59a rejects mixed pixels:false on legacy width rule");
  const mixedShiftCap = mkCap({
    dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16",
  });
  assert.equal(judge([mixedShiftCap], [
    { ...allowShift, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    exactAllow,
  ], ["rest"], { images: new Map([[mixedShiftCap, { v138: basePng, kit: shift1Down }]]) }).pass, false, "A54 rejects mixed shift declaration");

  // Unsupported non-object pixels values and nested throwing getters in pixels/scope fail closed with indexed problems (a3.1, a3.2).
  for (const [tag, badPixels] of [
    ["number", 1],
    ["string", "unrecognized"],
    ["function", () => true],
    ["false", false],
    ["array", []],
    ["non-plain-pin", { "w412-touch-dpr1-s1.3": 1 }],
  ]) {
    const cap = mkCap({ dpr: 1, changed: 12, maxChannelDelta: 10, differences: [] });
    const v = judge([cap], [{ ruling: "A116 bad pixels", state: "rest", pixels: badPixels }], ["rest"]);
    assert.equal(v.pass, false, `judge rejects pixels=${tag}`);
    assert.ok(v.problems.some(p => p.includes("Invalid allow-list entry at index 0")), `indexed diagnostic for pixels=${tag}`);
  }
  let nestedPinGetterCalls = 0;
  const nestedPinGetter = { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 12 };
  Object.defineProperty(nestedPinGetter, "maxChannelDelta", { enumerable: true, get() { nestedPinGetterCalls++; throw new Error("nested pin getter must never run"); } });
  const nestedPinVerdict = judge(
    [mkCap({ dpr: 1, changed: 12, maxChannelDelta: 1, differences: [] })],
    [{ ruling: "A116 nested pin getter", state: "rest", pixels: { "w412-touch-dpr1-s1.3": nestedPinGetter } }],
    ["rest"],
  );
  assert.equal(nestedPinVerdict.pass, false, "nested pin getter fails closed without throwing");
  assert.equal(nestedPinGetterCalls, 0, "nested pin getter must never be invoked (a4.2)");
  assert.ok(nestedPinVerdict.problems.some(p => p.includes("Invalid allow-list entry at index 0")));
  let nestedScopeGetterCalls = 0;
  const nestedScopeStates = [];
  Object.defineProperty(nestedScopeStates, "0", { enumerable: true, get() { nestedScopeGetterCalls++; throw new Error("nested scope getter must never run"); } });
  nestedScopeStates.length = 1;
  const nestedScopeVerdict = judge(
    [mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })],
    [{ id: "a50-bad", kind: "named", ruling: "A50", cause: "test", removalTrigger: 1, scope: { states: nestedScopeStates } }],
    ["rest"],
  );
  assert.equal(nestedScopeVerdict.pass, false, "nested scope getter fails closed without throwing");
  assert.equal(nestedScopeGetterCalls, 0, "nested scope getter must never be invoked (a4.2)");
  assert.ok(nestedScopeVerdict.problems.some(p => p.includes("Invalid allow-list entry at index 0")));

  // Judge rejects Proxy containers and nested Proxies (zero Proxy traps invoked), sparse allow arrays, non-string rulings, and independent contradictory equal-rect facts (a4.1, a5.1-a5.4, a6.1-a6.4).
  let proxyPinTrapCalls = 0;
  const targetPin = { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 12, maxChannelDelta: 1 };
  const proxyPin = new Proxy(targetPin, {
    get(target, prop, receiver) { proxyPinTrapCalls++; return Reflect.get(target, prop, receiver); },
    ownKeys(target) { proxyPinTrapCalls++; return Reflect.ownKeys(target); },
    getOwnPropertyDescriptor(target, prop) { proxyPinTrapCalls++; return Reflect.getOwnPropertyDescriptor(target, prop); },
  });
  const proxyPinVerdict = judge(
    [mkCap({ dpr: 1, changed: 12, maxChannelDelta: 1, differences: [] })],
    [{ ruling: "A116 proxied pin", state: "rest", pixels: { "w412-touch-dpr1-s1.3": proxyPin } }],
    ["rest"],
  );
  assert.equal(proxyPinVerdict.pass, false, "nested Proxy pin is rejected as non-plain data");
  assert.equal(proxyPinTrapCalls, 0, "zero Proxy traps invoked on nested Proxy pin");
  assert.ok(proxyPinVerdict.problems.includes("Invalid allow-list entry at index 0"));

  let liveEntryTrapCalls = 0;
  const liveProxyEntry = new Proxy({ ...exactAllow }, {
    getPrototypeOf(target) { liveEntryTrapCalls++; return Reflect.getPrototypeOf(target); },
    get(target, prop, receiver) { liveEntryTrapCalls++; return Reflect.get(target, prop, receiver); },
    ownKeys(target) { liveEntryTrapCalls++; return Reflect.ownKeys(target); },
    getOwnPropertyDescriptor(target, prop) { liveEntryTrapCalls++; return Reflect.getOwnPropertyDescriptor(target, prop); },
  });
  const liveProxyEntryVerdict = judge([mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })], [liveProxyEntry], ["rest"]);
  assert.equal(liveProxyEntryVerdict.pass, false, "live top-level Proxy entry fails closed (a7.1)");
  assert.equal(liveEntryTrapCalls, 0, "zero Proxy traps (including getPrototypeOf) invoked on top-level Proxy entry (a7.1)");
  assert.ok(liveProxyEntryVerdict.problems.includes("Invalid allow-list entry at index 0"));

  const { proxy: revokedEntry, revoke } = Proxy.revocable({ ruling: "A116 revoked" }, {});
  revoke();
  const revokedVerdict = judge([mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })], [revokedEntry], ["rest"]);
  assert.equal(revokedVerdict.pass, false, "revoked Proxy entry fails closed without throwing");
  assert.ok(revokedVerdict.problems.includes("Invalid allow-list entry at index 0"));

  const { proxy: revokedAllow, revoke: revokeAllow } = Proxy.revocable([exactAllow], {});
  revokeAllow();
  const revokedAllowVerdict = judge([mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })], revokedAllow, ["rest"]);
  assert.equal(revokedAllowVerdict.pass, false, "revoked array Proxy fails closed without throwing");
  assert.ok(revokedAllowVerdict.problems.includes("Invalid allow-list container"));

  let hidingProxyTraps = 0;
  const hidingAllow = new Proxy([exactAllow], {
    ownKeys() { hidingProxyTraps++; return ["length"]; },
    getOwnPropertyDescriptor(target, prop) {
      hidingProxyTraps++;
      if (prop === "length") return { value: 0, writable: true, enumerable: false, configurable: false };
      return undefined;
    },
    get(target, prop, receiver) {
      hidingProxyTraps++;
      if (prop === "length") return 0;
      return Reflect.get(target, prop, receiver);
    },
  });
  const hidingVerdict = judge([mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })], hidingAllow, ["rest"]);
  assert.equal(hidingVerdict.pass, false, "hiding-slot array Proxy cannot silently drop stale entries (a6.1)");
  assert.equal(hidingProxyTraps, 0, "zero Proxy traps invoked on array Proxy container");
  assert.ok(hidingVerdict.problems.includes("Invalid allow-list container"));

  const sparseAllow = new Array(5);
  sparseAllow[0] = exactAllow;
  const sparseVerdict = judge([mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })], sparseAllow, ["rest"]);
  assert.equal(sparseVerdict.pass, false, "sparse allow array rejected before slot traversal (a6.2)");
  assert.deepEqual(sparseVerdict.problems, ["Invalid allow-list container"]);

  let nestedArrTrapCalls = 0;
  const proxiedStates = new Proxy(["rest"], {
    get(target, prop, receiver) { nestedArrTrapCalls++; return Reflect.get(target, prop, receiver); },
    ownKeys(target) { nestedArrTrapCalls++; return Reflect.ownKeys(target); },
    getOwnPropertyDescriptor(target, prop) { nestedArrTrapCalls++; return Reflect.getOwnPropertyDescriptor(target, prop); },
  });
  const proxiedScopeVerdict = judge(
    [mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })],
    [{ id: "a50-proxied", kind: "named", ruling: "A50", cause: "test", removalTrigger: 1, scope: { states: proxiedStates } }],
    ["rest"],
  );
  assert.equal(proxiedScopeVerdict.pass, false, "nested Proxy array in scope is rejected (a6.1/a6.3)");
  assert.equal(nestedArrTrapCalls, 0, "zero Proxy traps invoked on nested Proxy array");
  assert.ok(proxiedScopeVerdict.problems.includes("Invalid allow-list entry at index 0"));
  assert.throws(() => parityLib.snapshotPlainData(proxiedStates, "scope.states"), Refusal, "snapshotPlainData refuses Proxy directly with Refusal (a6.3)");

  const badRulingObj = Object.create(null);
  badRulingObj.toString = null;
  badRulingObj.valueOf = null;
  const badRulingVerdict = judge(
    [mkCap({ dpr: 1, changed: 0, maxChannelDelta: 0, differences: [] })],
    [{ ruling: badRulingObj, state: "rest", part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" }],
    ["rest"],
  );
  assert.equal(badRulingVerdict.pass, false, "non-string ruling fails closed without throwing in stale reporting (a5.3)");
  assert.ok(badRulingVerdict.problems.includes("Invalid allow-list entry at index 0"));

  // Contradictory equal-rect facts tested independently (rectDifferences alone vs rectDeltas alone) on D-076, A48, and A54 (a5.4, a6.4).
  for (const [label, applyContra] of [
    ["rectDifferences-only", c => { c.facts.rectDifferences = ["title"]; }],
    ["rectDeltas-only", c => { c.rectDeltas = [{ part: "title", property: "x", v138: 0, kit: 4, delta: 4 }]; }],
  ]) {
    const d076Cap = mkCap({ dpr: 1, changed: 12, maxChannelDelta: 1 });
    applyContra(d076Cap);
    assert.equal(judge([d076Cap], [exactAllow], ["rest"]).pass, false, `D-076 rejects ${label}`);
    const a48Cap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 40, maxChannelDelta: 120 });
    applyContra(a48Cap);
    assert.equal(judge([a48Cap], [exactAllow], ["rest"]).pass, false, `A48 rejects ${label}`);
    const a54Cap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16" });
    applyContra(a54Cap);
    assert.equal(judge([a54Cap], [allowShift, exactAllow], ["rest"], { images: new Map([[a54Cap, { v138: basePng, kit: shift1Down }]]) }).pass, false, `A54 rejects ${label}`);
  }

  // (4) Negative / fail-closed matrix across ALL three gates (D-076, A48, A54).
  const getterAllow = { state: "rest", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" };
  Object.defineProperty(getterAllow, "ruling", { enumerable: true, get: () => "A113" });
  const getterKitAllow = { ruling: "A113", state: "rest", scale: 1.3, part: "root", property: "line-height", v138: "27.04px" };
  Object.defineProperty(getterKitAllow, "kit", { enumerable: true, get: () => "23.4px" });
  const badValueAllows = [
    ["no-a-number", { ...exactAllow, ruling: "D-076 line-height" }],
    ["b6-not-a-number", { ...exactAllow, ruling: "B6 line-height" }],
    ["issue-only-no-a-number", { ...exactAllow, ruling: "#451 line-height" }],
    ["missing-kit", { ruling: "A113", state: "rest", scale: 1.3, part: "root", property: "line-height", v138: "27.04px" }],
    ["missing-v138", { ruling: "A113", state: "rest", scale: 1.3, part: "root", property: "line-height", kit: "23.4px" }],
    ["wrong-kit", { ...exactAllow, kit: "24px" }],
    ["wrong-v138", { ...exactAllow, v138: "28px" }],
    ["wrong-part", { ...exactAllow, part: "other" }],
    ["wrong-property", { ...exactAllow, property: "font-size" }],
    ["pixels-false-mixed", { ...exactAllow, pixels: false }],
    ["getter-ruling", getterAllow],
    ["getter-kit", getterKitAllow],
  ];
  for (const [tag, badEntry] of badValueAllows) {
    assert.equal(judge([mkCap({ dpr: 1, maxChannelDelta: 1 })], [badEntry], ["rest"]).pass, false, `D-076 rejects ${tag}`);
    assert.equal(judge([mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, maxChannelDelta: 120 })], [badEntry], ["rest"]).pass, false, `A48 rejects ${tag}`);
    const sCap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16" });
    assert.equal(judge([sCap], [allowShift, badEntry], ["rest"], { images: new Map([[sCap, { v138: basePng, kit: shift1Down }]]) }).pass, false, `A54 rejects ${tag}`);
  }

  // Extra unruled or uncovered second value difference fails all three gates.
  const extraDiff = { part: "root", property: "color", v138: "rgb(1, 1, 1)", kit: "rgb(2, 2, 2)" };
  for (const extraAllows of [[exactAllow], [exactAllow, { ruling: "unruled", state: "rest", ...extraDiff }]]) {
    assert.equal(judge([mkCap({ dpr: 1, differences: [lineHeightDiff, extraDiff] })], extraAllows, ["rest"]).pass, false);
    assert.equal(judge([mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, maxChannelDelta: 120, differences: [lineHeightDiff, extraDiff] })], extraAllows, ["rest"]).pass, false);
    const sCap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16", differences: [lineHeightDiff, extraDiff] });
    assert.equal(judge([sCap], [allowShift, ...extraAllows], ["rest"], { images: new Map([[sCap, { v138: basePng, kit: shift1Down }]]) }).pass, false);
  }

  // Missing DOM part ("present"), position properties (x/y), reserved input part (input/INPUT), system font-face, duplicate diff, contradictory valuesEqual, getter diff, and unequal rects all fail closed (a8.1).
  const presentDiff = { part: "badge", property: "present", v138: "yes", kit: "no" };
  assert.equal(judge([mkCap({ dpr: 1, differences: [presentDiff] })], [{ ruling: "A116 #4", state: "rest", ...presentDiff }], ["rest"]).pass, false);
  const posXDiff = { part: "root", property: "x", v138: 0, kit: 1 };
  const inputFocusDiff = { part: "input", property: "focus", v138: "false", kit: "true" };
  const inputColorDiff = { part: "INPUT", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" };
  for (const [tag, badDiff] of [["root.x", posXDiff], ["input.focus", inputFocusDiff], ["INPUT.color", inputColorDiff]]) {
    const badAllow = { ruling: "A116 #4", state: "rest", ...badDiff };
    assert.equal(judge([mkCap({ dpr: 1, differences: [badDiff] })], [badAllow], ["rest"]).pass, false, `D-076 rejects ${tag}`);
    assert.equal(judge([mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, maxChannelDelta: 120, differences: [badDiff] })], [badAllow], ["rest"]).pass, false, `A48 rejects ${tag}`);
    const sCap = mkCap({ dpr: 1.5, width: 1440, touch: false, scale: 1.3, changed: 8, maxChannelDelta: 237, v138Size: "16x16", kitSize: "16x16", differences: [badDiff] });
    assert.equal(judge([sCap], [allowShift, badAllow], ["rest"], { images: new Map([[sCap, { v138: basePng, kit: shift1Down }]]) }).pass, false, `A54 rejects ${tag}`);
  }
  // Case-insensitive reserved part name ("INPUT") is rejected by validateComponent and A59(a) geometry too (a9.1).
  const upperInputSpec = field();
  upperInputSpec.parts.INPUT = ":scope > input";
  assert.throws(() => validateComponent(upperInputSpec, "j3field"), /reserved for the tool's input facts/, "validateComponent rejects uppercase INPUT part");
  const a59ReservedCap = mkCap({
    dpr: 1.5,
    width: 1440,
    touch: false,
    scale: 1.3,
    changed: 40,
    maxChannelDelta: 120,
    v138Rects: { root: { x: 0, y: 0, width: 380, height: 180 }, INPUT: { x: 0, y: 0, width: 100, height: 20 } },
    kitRects: { root: { x: 0, y: 0, width: 380, height: 180 }, INPUT: { x: 0, y: 0, width: 104, height: 20 } },
    differences: [{ part: "INPUT", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "INPUT", property: "width", v138: 100, kit: 104, delta: 4 }],
  });
  assert.equal(judge([a59ReservedCap], [
    { ruling: "A56 INPUT width +4", state: "rest", part: "INPUT", property: "width", rectDelta: 4 },
    exactAllow,
  ], ["rest"]).pass, false, "A59a rejects reserved INPUT part rectDelta (a9.1)");
  const sysFontDiff = { part: "root", property: "font-face", v138: "Hack Nerd Font", kit: "system font (DejaVu)" };
  assert.equal(judge([mkCap({ dpr: 1, differences: [sysFontDiff] })], [{ ruling: "A116 #4", state: "rest", ...sysFontDiff }], ["rest"]).pass, false);
  assert.equal(judge([mkCap({ dpr: 1, differences: [lineHeightDiff, lineHeightDiff] })], [exactAllow], ["rest"]).pass, false);
  assert.equal(judge([mkCap({ dpr: 1, differences: [lineHeightDiff], valuesEqual: true })], [exactAllow], ["rest"]).pass, false);
  assert.equal(judge([mkCap({ dpr: 1, rectsEqual: false })], [exactAllow], ["rest"]).pass, false);
  const getterDiff = { part: "root", property: "line-height", kit: "23.4px" };
  Object.defineProperty(getterDiff, "v138", { enumerable: true, get: () => "27.04px" });
  assert.equal(judge([mkCap({ dpr: 1, differences: [getterDiff] })], [exactAllow], ["rest"]).pass, false);

  // (5) B6 pixelMatches (maxChannelDelta) is NOT loosened: raw facts.valuesEqual === false still blocks a B6 pin,
  // and a leftover temporary B6 maxChannelDelta pin becomes stale once D-076 passes automatically.
  const b6Delta2Cap = mkCap({ dpr: 1, changed: 4, maxChannelDelta: 2 });
  assert.equal(judge([b6Delta2Cap], [
    exactAllow,
    {
      ruling: "B6 delta-2 pin",
      state: "rest",
      pixels: { "w412-touch-dpr1-s1.3": { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 4, maxChannelDelta: 2 } },
    },
  ], ["rest"]).pass, false, "B6 maxChannelDelta pin still requires raw valuesEqual === true");

  const staleTempPinCap = mkCap({ dpr: 1, changed: 4, maxChannelDelta: 1 });
  const staleTempVerdict = judge([staleTempPinCap], [
    exactAllow,
    {
      ruling: "A116 #4 temp B6 pin",
      state: "rest",
      pixels: { "w412-touch-dpr1-s1.3": { v138Size: "400x200", kitSize: "400x200", v138Sha256: "1".repeat(64), kitSha256: "2".repeat(64), changed: 4, maxChannelDelta: 1 } },
    },
  ], ["rest"]);
  assert.equal(staleTempPinCap.status, "raster-only");
  assert.equal(staleTempVerdict.pass, false, "leftover temporary B6 maxChannelDelta pin is flagged stale once D-076 passes automatically");
  assert.ok(staleTempVerdict.problems.some(p => p.includes("Stale allow-list entry")));

  // (6) Saved --previous baselines accept valid A117 #4 rows (D-076, A48, and A59a + A117 #4) and reject tampered/mixed/colliding/contradictory ones.
  const prevRoot = mkdtempSync(path.join(os.tmpdir(), "parity-a117-"));
  const validSavedRow = (over = {}) => ({
    state: "rest",
    profile: "w412-touch-dpr1-s1.3",
    status: "raster-only",
    rasterOnly: true,
    pass: true,
    differences: [lineHeightDiff],
    unexpected: [],
    allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling }],
    pixels: { changed: 12, v138Size: "400x200", kitSize: "400x200", maxChannelDelta: 1 },
    facts: { valuesEqual: false, rectsEqual: true, rectDifferences: [], maxChannelDelta: 1 },
    ...over,
  });
  const validA59Row = (over = {}) => validSavedRow({
    profile: "w1440-dpr1.5-s1.3",
    rectsAllowed: true,
    differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
    rectDeltas: [{ part: "title", property: "width", v138: 100, kit: 104, delta: 4 }],
    allowed: [
      { ...lineHeightDiff, ruling: exactAllow.ruling },
      { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
      { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
    ],
    pixels: { changed: 40, v138Size: "400x200", kitSize: "400x200", maxChannelDelta: 120 },
    facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["title"], maxChannelDelta: 120 },
    ...over,
  });
  try {
    const okIntFile = path.join(prevRoot, "ok-int.json");
    const savedInt = { component: "j3datatable", environment: { browser: "136.0.7103.25" }, captures: [validSavedRow()] };
    writeFileSync(okIntFile, JSON.stringify(savedInt));
    assert.equal(parityLib.loadPreviousSummary(okIntFile).captures[0].pixels.changed, 12);

    const curInt = mkCap({ dpr: 1, changed: 18 });
    judge([curInt], [exactAllow], ["rest"]);
    const deltaSummary = parityLib.summarizeRasterOnly([curInt], {
      componentId: "j3datatable",
      browser: "136.0.7103.25",
      previous: savedInt,
      states: ["rest"],
    });
    assert.equal(deltaSummary.compared, true);
    assert.equal(deltaSummary.deltaChanged, 6);

    const okA59File = path.join(prevRoot, "ok-a59.json");
    writeFileSync(okA59File, JSON.stringify({
      component: "j3datatable",
      environment: { browser: "136.0.7103.25" },
      captures: [validA59Row()],
    }));
    assert.equal(parityLib.loadPreviousSummary(okA59File).captures.length, 1);

    for (const [tag, badRow] of [
      ["missing-a-number", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: "D-076" }] })],
      ["missing-kit", validSavedRow({ allowed: [{ part: "root", property: "line-height", v138: "27.04px", ruling: "A113" }] })],
      ["mismatched-kit", validSavedRow({ allowed: [{ ...lineHeightDiff, kit: "24px", ruling: "A113" }] })],
      ["equal-sides", validSavedRow({ differences: [{ part: "root", property: "line-height", v138: "27.04px", kit: "27.04px" }], allowed: [{ part: "root", property: "line-height", v138: "27.04px", kit: "27.04px", ruling: "A113" }] })],
      ["extra-allowed", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: "A113" }, { part: "root", property: "color", v138: "a", kit: "b", ruling: "A113" }] })],
      ["dup-allowed", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: "A113" }, { ...lineHeightDiff, ruling: "A113" }] })],
      ["missing-allowed", validSavedRow({ allowed: [] })],
      ["null-allowed", validSavedRow({ allowed: null })],
      ["smuggled-pixel-pin", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: "A113" }, { part: "crop", property: "pixels", ruling: "A113" }] })],
      ["smuggled-shift", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: "A113" }, { part: "crop", property: "shift", ruling: "A54" }] })],
      // Mixed fields on existing allowed rows and null-byte tuple collisions must be refused (a1.2).
      ["mixed-pixels-on-d076-row", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, pixels: {} }] })],
      ["mixed-rectDelta-on-d076-row", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, rectDelta: 4 }] })],
      ["mixed-shift-on-d076-row", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, shift: { dx: 1, dy: 0 } }] })],
      ["mixed-named-on-d076-row", validSavedRow({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, kind: "named" }] })],
      ["mixed-pixels-on-a59-row", validA59Row({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, pixels: {} }, { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" }, { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" }] })],
      ["mixed-named-on-a59-row", validA59Row({ allowed: [{ ...lineHeightDiff, ruling: exactAllow.ruling, kind: "named" }, { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" }, { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" }] })],
      ["nul-delimiter-collision", validSavedRow({
        differences: [{ part: "root", property: "x\u0000color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)" }],
        allowed: [{ part: "root\u0000x", property: "color", v138: "rgb(1, 2, 3)", kit: "rgb(4, 5, 6)", ruling: "A113" }],
      })],
      // Contradictory measured geometry (width diff with rectsEqual=true or unmatched width diff under A59a) must be refused (a1.3).
      ["d076-width-contradiction", validSavedRow({ differences: [widthDiff], allowed: [{ ...widthDiff, ruling: "A116 #4" }] })],
      ["a59-unmatched-width", validA59Row({
        differences: [widthDiff],
        rectDeltas: [{ part: "title", property: "x", v138: 1, kit: 5, delta: 4 }],
        allowed: [
          { ...widthDiff, ruling: "A116 #4" },
          { part: "title", property: "rect.x", v138: 1, kit: 5, delta: 4, ruling: "A56" },
        ],
      })],
      ["valuesEqual-true-contradiction", validSavedRow({ facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 1 } })],
      ["saved-rectDifferences-only", validSavedRow({ facts: { valuesEqual: false, rectsEqual: true, rectDifferences: ["title"], maxChannelDelta: 1 } })],
      ["saved-rectDeltas-only", validSavedRow({ rectDeltas: [{ part: "title", property: "x", v138: 0, kit: 4, delta: 4 }] })],
      // Saved A117 evidence must reject position properties (x/y) and reserved input facts/parts (a8.1).
      ["saved-root-x", validSavedRow({ differences: [posXDiff], allowed: [{ ...posXDiff, ruling: "A116 #4" }] })],
      ["saved-root-y", validSavedRow({ differences: [{ part: "root", property: "y", v138: 0, kit: 1 }], allowed: [{ part: "root", property: "y", v138: 0, kit: 1, ruling: "A116 #4" }] })],
      ["saved-input-focus", validSavedRow({ differences: [inputFocusDiff], allowed: [{ ...inputFocusDiff, ruling: "A116 #4" }] })],
      ["saved-input-color", validSavedRow({ differences: [inputColorDiff], allowed: [{ ...inputColorDiff, ruling: "A116 #4" }] })],
      ["saved-a59-input-color", validA59Row({
        differences: [{ part: "title", property: "width", v138: 100, kit: 104 }, inputColorDiff],
        allowed: [
          { ...inputColorDiff, ruling: "A116 #4" },
          { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
        ],
      })],
      ["saved-a59-reserved-input-width", validA59Row({
        differences: [{ part: "input", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
        rectDeltas: [{ part: "input", property: "width", v138: 100, kit: 104, delta: 4 }],
        allowed: [
          { ...lineHeightDiff, ruling: exactAllow.ruling },
          { part: "input", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "input", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
        ],
        facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["input"], maxChannelDelta: 120 },
      })],
      ["saved-a59-reserved-INPUT-width", validA59Row({
        differences: [{ part: "INPUT", property: "width", v138: 100, kit: 104 }, lineHeightDiff],
        rectDeltas: [{ part: "INPUT", property: "width", v138: 100, kit: 104, delta: 4 }],
        allowed: [
          { ...lineHeightDiff, ruling: exactAllow.ruling },
          { part: "INPUT", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "INPUT", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
        ],
        facts: { valuesEqual: false, rectsEqual: false, rectDifferences: ["INPUT"], maxChannelDelta: 120 },
      })],
      ["present-property", validSavedRow({ differences: [presentDiff], allowed: [{ ...presentDiff, ruling: "A116 #4" }] })],
      ["system-font", validSavedRow({ differences: [sysFontDiff], allowed: [{ ...sysFontDiff, ruling: "A116 #4" }] })],
      ["a59-unruled-extra", validA59Row({
        allowed: [
          { ...lineHeightDiff, ruling: "no-a-number" },
          { part: "title", property: "width", v138: 100, kit: 104, ruling: "A56" },
          { part: "title", property: "rect.width", v138: 100, kit: 104, delta: 4, ruling: "A56" },
        ],
      })],
    ]) {
      const f = path.join(prevRoot, `${tag}.json`);
      const prevDoc = { component: "j3datatable", environment: { browser: "136.0.7103.25" }, captures: [badRow] };
      writeFileSync(f, JSON.stringify(prevDoc));
      assert.throws(() => parityLib.loadPreviousSummary(f), Refusal, tag);
      const directBad = parityLib.summarizeRasterOnly([curInt], {
        componentId: "j3datatable",
        browser: "136.0.7103.25",
        previous: prevDoc,
        states: ["rest"],
      });
      assert.equal(directBad.compared, false, `direct summarizeRasterOnly rejects ${tag}`);
      assert.equal(directBad.previousTotalChanged, null, `direct summarizeRasterOnly excludes ${tag}`);
    }
    // Direct summarizeRasterOnly rejects in-memory arrays with custom Symbol.iterator (a9.2).
    const evilDiffs = [inputColorDiff];
    evilDiffs[Symbol.iterator] = function* () {};
    const evilAllowed = [{ ...inputColorDiff, ruling: "A116 #4" }];
    evilAllowed[Symbol.iterator] = function* () {};
    const evilDirect = parityLib.summarizeRasterOnly([curInt], {
      componentId: "j3datatable",
      browser: "136.0.7103.25",
      previous: {
        component: "j3datatable",
        environment: { browser: "136.0.7103.25" },
        captures: [validSavedRow({ differences: evilDiffs, allowed: evilAllowed })],
      },
      states: ["rest"],
    });
    assert.equal(evilDirect.compared, false, "direct summarizeRasterOnly rejects custom-iterator arrays (a9.2)");
    assert.equal(evilDirect.previousTotalChanged, null);
  } finally {
    rmSync(prevRoot, { recursive: true, force: true });
  }
});

test("A126: runner-class accepted-SHA sets, passAtZero swap, third-value rejection, and runner class logging (#502)", () => {
  const { runnerClassOf, summaryMarkdown } = parityLib;
  assert.equal(typeof runnerClassOf, "function", "parity-lib must export runnerClassOf");
  assert.equal(runnerClassOf("7.0.0-1018-aws"), "aws");
  assert.equal(runnerClassOf("7.0.0-1020-azure"), "azure");
  assert.equal(runnerClassOf("6.8.0-1021-gcp"), "gcp");
  assert.equal(runnerClassOf({ os: ["Linux", "#21", "7.0.0-1020-azure", "x64", "abc"] }), "azure");
  assert.equal(runnerClassOf(""), null);

  const awsV = "1".repeat(64);
  const awsK = "2".repeat(64);
  const azureV = "3".repeat(64);
  const azureK = "4".repeat(64);
  const thirdV = "5".repeat(64);
  const thirdK = "6".repeat(64);

  const twoClassAllow = [{
    id: "a126-two-class",
    ruling: "Analyst A126: runner-class AA variance",
    cause: "AWS and Azure kernels rasterize one SVG edge differently at DPR 1.",
    removalTrigger: "permanent",
    state: "rest",
    pixels: {
      "w1024-dpr1-s1": {
        byRunnerClass: {
          aws: { v138Size: "200x40", kitSize: "200x40", changed: 6, v138Sha256: awsV, kitSha256: awsK },
          azure: { v138Size: "200x40", kitSize: "200x40", changed: 6, v138Sha256: azureV, kitSha256: azureK },
        },
      },
    },
  }];

  const mkCap = ({ width = 1024, touch = false, scale = 1, changed = 6, v138Sha256 = awsV, kitSha256 = awsK, maxChannelDelta = 40 } = {}) => ({
    state: "rest",
    profile: profile({ width, touch, dpr: 1, scale }),
    differences: [],
    pixels: {
      changed,
      maxChannelDelta: changed === 0 ? 0 : maxChannelDelta,
      v138Size: "200x40",
      kitSize: "200x40",
      v138Sha256,
      kitSha256,
    },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: changed === 0 ? 0 : maxChannelDelta },
  });

  // 1. Validate schema accepts valid two-class pin set.
  const okSpec = field();
  okSpec.states = { rest: okSpec.states.help };
  okSpec.allow = twoClassAllow.map(e => ({ ...e }));
  validateComponent(okSpec, "j3field", { strictAllowances: true });

  // 2. Both declared runner classes pass with their own exact pair.
  assert.equal(judge([mkCap({ v138Sha256: awsV, kitSha256: awsK })], twoClassAllow, ["rest"], { runnerClass: "aws" }).pass, true);
  assert.equal(judge([mkCap({ v138Sha256: azureV, kitSha256: azureK })], twoClassAllow, ["rest"], { runnerClass: "azure" }).pass, true);

  // 3. Cross-class mismatch (Azure bytes on AWS runner) fails; third SHA value fails (even at maxChannelDelta=1); third class fails; missing runnerClass fails.
  assert.equal(judge([mkCap({ v138Sha256: azureV, kitSha256: azureK })], twoClassAllow, ["rest"], { runnerClass: "aws" }).pass, false);
  assert.equal(judge([mkCap({ v138Sha256: thirdV, kitSha256: thirdK, maxChannelDelta: 1 })], twoClassAllow, ["rest"], { runnerClass: "aws" }).pass, false);
  assert.equal(judge([mkCap({ v138Sha256: awsV, kitSha256: awsK })], twoClassAllow, ["rest"], { runnerClass: "gcp" }).pass, false);
  assert.equal(judge([mkCap({ v138Sha256: awsV, kitSha256: awsK })], twoClassAllow, ["rest"]).pass, false);

  // 4. passAtZero swap: 0 px on AWS + exact pin on Azure.
  const swapAllow = [{
    id: "a126-zero-swap",
    ruling: "Analyst A126: Working-SVG s1.3 AA swap",
    cause: "AWS matches at 0 px while Azure differs by 6 AA pixels under the same Working-SVG cause.",
    removalTrigger: "permanent",
    state: "rest",
    pixels: {
      "w412-touch-dpr1-s1.3": {
        byRunnerClass: {
          aws: { passAtZero: true },
          azure: { v138Size: "200x40", kitSize: "200x40", changed: 6, v138Sha256: azureV, kitSha256: azureK },
        },
      },
    },
  }];
  const okSwapSpec = field();
  okSwapSpec.states = { rest: okSwapSpec.states.help };
  okSwapSpec.allow = swapAllow;
  validateComponent(okSwapSpec, "j3field", { strictAllowances: true });

  const zeroOnAws = mkCap({ width: 412, touch: true, scale: 1.3, changed: 0 });
  const vAwsZero = judge([zeroOnAws], swapAllow, ["rest"], { runnerClass: "aws" });
  assert.equal(vAwsZero.pass, true, `0 px on passAtZero class must pass without stale error: ${vAwsZero.problems.join("; ")}`);
  assert.equal(vAwsZero.stale.length, 0);

  // Non-zero on passAtZero class fails (even at maxChannelDelta=1, no D-076 bypass).
  const nonzeroOnAws = mkCap({ width: 412, touch: true, scale: 1.3, changed: 2, v138Sha256: thirdV, kitSha256: thirdK, maxChannelDelta: 1 });
  assert.equal(judge([nonzeroOnAws], swapAllow, ["rest"], { runnerClass: "aws" }).pass, false);

  // Exact Azure pin passes on Azure; 0 px on Azure fails as stale (Azure did not declare passAtZero).
  const exactOnAzure = mkCap({ width: 412, touch: true, scale: 1.3, changed: 6, v138Sha256: azureV, kitSha256: azureK });
  assert.equal(judge([exactOnAzure], swapAllow, ["rest"], { runnerClass: "azure" }).pass, true);
  const staleOnAzure = judge([mkCap({ width: 412, touch: true, scale: 1.3, changed: 0 })], swapAllow, ["rest"], { runnerClass: "azure" });
  assert.equal(staleOnAzure.pass, false);
  assert.ok(staleOnAzure.problems.some(p => /Stale allow-list entry/.test(p)));

  // 5. Invalid byRunnerClass shapes are refused by validateComponent.
  for (const [label, badPin] of [
    ["empty-set", { byRunnerClass: {} }],
    ["mixed-flat-and-set", { v138Size: "200x40", kitSize: "200x40", kitSha256: awsK, byRunnerClass: { aws: { passAtZero: true } } }],
    ["all-pass-at-zero", { byRunnerClass: { aws: { passAtZero: true }, azure: { passAtZero: true } } }],
    ["pass-at-zero-false", { byRunnerClass: { aws: { passAtZero: false }, azure: { v138Size: "200x40", kitSize: "200x40", v138Sha256: azureV, kitSha256: azureK } } }],
    ["pass-at-zero-mixed", { byRunnerClass: { aws: { passAtZero: true, kitSha256: awsK }, azure: { v138Size: "200x40", kitSize: "200x40", v138Sha256: azureV, kitSha256: azureK } } }],
    ["bad-class-name", { byRunnerClass: { AWS: { v138Size: "200x40", kitSize: "200x40", v138Sha256: awsV, kitSha256: awsK } } }],
    ["missing-v138-on-permanent", { byRunnerClass: { aws: { v138Size: "200x40", kitSize: "200x40", kitSha256: awsK } } }],
  ]) {
    const badSpec = field();
    badSpec.states = { rest: badSpec.states.help };
    badSpec.allow = [{
      id: "a126-bad",
      ruling: "Analyst A126: bad pin",
      cause: "Test invalid pin.",
      removalTrigger: "permanent",
      state: "rest",
      pixels: { "w1024-dpr1-s1": badPin },
    }];
    assert.throws(() => validateComponent(badSpec, "j3field", { strictAllowances: true }), Refusal, label);
  }

  // 6. Report logs runner class and kernel string.
  const md = summaryMarkdown({
    component: { id: "j3field", route: "/components/j3field/", v138: { hash: "j3field" }, kit: { component: "J3Field", fixture: "/tests/browser/parity.ts" }, states: { rest: {} } },
    options: { widths: [1024], dprs: [1], scales: [1], touch: false },
    states: ["rest"],
    captures: [zeroOnAws],
    verdict: vAwsZero,
    browser: "160.0.8195.19",
    runnerClass: "aws",
    kernel: "7.0.0-1018-aws",
  });
  assert.match(md, /Runner class: aws \(kernel 7\.0\.0-1018-aws\)\./);

  // 7. Review a1.1 & a1.2 regressions: reserved/proxy runnerClassOf, strict direct judge() byRunnerClass validation,
  //    and unconditional v138Sha256 requirement on non-zero byRunnerClass branches even on temporary/non-strict entries.
  assert.equal(runnerClassOf("7.0.0-1018-constructor"), null);
  assert.equal(runnerClassOf("constructor"), null);
  assert.equal(runnerClassOf("prototype"), null);
  assert.equal(runnerClassOf("__proto__"), null);
  assert.equal(runnerClassOf(new Date()), null);
  assert.equal(runnerClassOf(new Proxy({ runnerClass: "aws" }, {})), null);
  assert.equal(runnerClassOf({ os: new Proxy(["Linux", "#1", "7.0.0-1018-aws", "x64", "a"], {}) }), null);

  for (const [label, malformedPin] of [
    ["judge-missing-v138", { byRunnerClass: { aws: { v138Size: "200x40", kitSize: "200x40", kitSha256: awsK } } }],
    ["judge-missing-kit", { byRunnerClass: { aws: { v138Size: "200x40", kitSize: "200x40", v138Sha256: awsV } } }],
    ["judge-mixed-pass-at-zero", { byRunnerClass: { aws: { passAtZero: true, v138Size: "200x40", kitSize: "200x40", v138Sha256: awsV, kitSha256: awsK } } }],
    ["judge-all-pass-at-zero", { byRunnerClass: { aws: { passAtZero: true } } }],
    ["judge-uppercase-class", { byRunnerClass: { AWS: { v138Size: "200x40", kitSize: "200x40", v138Sha256: awsV, kitSha256: awsK } } }],
    ["judge-reserved-class", { byRunnerClass: { constructor: { v138Size: "200x40", kitSize: "200x40", v138Sha256: awsV, kitSha256: awsK } } }],
  ]) {
    const res = judge(
      [mkCap({ v138Sha256: awsV, kitSha256: awsK })],
      [{ ruling: "Analyst A126: malformed", state: "rest", pixels: { "w1024-dpr1-s1": malformedPin } }],
      ["rest"],
      { runnerClass: "aws" },
    );
    assert.equal(res.pass, false, `${label} must fail in direct judge()`);
    assert.ok(res.problems.some(p => /Invalid allow-list entry/.test(p)), `${label} must be flagged invalid, got: ${res.problems.join("; ")}`);
  }

  // Temporary numeric removalTrigger and non-strict validateComponent MUST still require v138Sha256 on byRunnerClass branches (a1.2).
  const tempNoV138 = field();
  tempNoV138.states = { rest: tempNoV138.states.help };
  tempNoV138.allow = [{
    id: "a126-temp-missing-v138",
    ruling: "Analyst A126: temp pin missing v138Sha256",
    cause: "Temp pin must still require both SHAs.",
    removalTrigger: 486,
    state: "rest",
    pixels: { "w1024-dpr1-s1": { byRunnerClass: { aws: { v138Size: "200x40", kitSize: "200x40", kitSha256: awsK } } } },
  }];
  assert.throws(() => validateComponent(tempNoV138, "j3field", { strictAllowances: false }), Refusal);
  assert.throws(() => validateComponent(tempNoV138, "j3field", { strictAllowances: true }), Refusal);
});

test("v138Hash names a v1.38 page, or the component is refused (#683)", () => {
  const withHash = v138Hash => {
    const spec = field();
    spec.states = { help: { ...spec.states.help, v138Hash } };
    return spec;
  };
  assert.doesNotThrow(() => validateComponent(withHash("gallery-shell"), "j3field"));
  for (const bad of [null, undefined, 3, "", "#gallery-shell", "Gallery", "a/b", " a"]) {
    assert.throws(() => validateComponent(withHash(bad), "j3field"), /v138Hash must name a v1\.38 page/, String(bad));
  }
});

test("A133: v138Open validation and kind='not-comparable' exemption, summary, and strict guards (#451)", () => {
  const { notComparableFor, NOT_COMPARABLE_PREFIX } = parityLib;
  const baseSpec = () => {
    const spec = field();
    spec.states = {
      hover: { ...spec.states.help, v138Open: { trigger: "#example button", selector: "#example .j3-fly", whenHidden: true } },
      disabled: { ...spec.states.help },
    };
    spec.allow = [{
      id: "a133-touch-sheet-vs-static",
      kind: "not-comparable",
      reason: "not comparable: kit phone sheet vs v1.38 static specimen (A133)",
      ruling: "Analyst A133: touch phone sheet vs v1.38 static specimen",
      cause: "Kit opens as a bottom sheet on phones while v1.38 draws a static popup.",
      removalTrigger: "permanent",
      scope: { states: ["hover", "disabled"], widths: [412], touch: [true] },
    }];
    return spec;
  };

  // 1. Valid v138Open + kind="not-comparable" passes strict validateComponent.
  assert.doesNotThrow(() => validateComponent(baseSpec(), "j3field", { strictAllowances: true }));

  // 2. Malformed v138Open rejected.
  for (const [label, badOpen] of [
    ["null", null],
    ["empty-trigger", { trigger: "   " }],
    ["empty-selector", { trigger: "button", selector: "" }],
    ["non-bool-whenHidden", { trigger: "button", whenHidden: "yes" }],
    ["unknown-key", { trigger: "button", extra: true }],
  ]) {
    const bad = baseSpec();
    bad.states.hover.v138Open = badOpen;
    assert.throws(() => validateComponent(bad, "j3field", { strictAllowances: true }), Refusal, label);
  }

  // 3. Malformed kind="not-comparable" rejected (bad prefix, unbounded wildcard, empty scope, missing metadata, mixed keys, getters).
  for (const [label, mutate] of [
    ["missing-prefix", s => { s.allow[0].reason = "phone sheet"; }],
    ["empty-after-prefix", s => { s.allow[0].reason = NOT_COMPARABLE_PREFIX + "   "; }],
    ["unbounded-no-scope", s => { delete s.allow[0].scope; }],
    ["empty-scope", s => { s.allow[0].scope = {}; }],
    ["noop-touch-scope", s => { s.allow[0].scope = { touch: [true, false] }; }],
    ["noop-widths-scope", s => { s.allow[0].scope = { widths: [1440, 1280, 1024, 412] }; }],
    ["noop-all-states-scope", s => { s.allow[0].scope = { states: ["hover", "disabled"] }; }],
    ["wildcard-state-only", s => { delete s.allow[0].scope; s.allow[0].state = "*"; }],
    ["ruling-no-a-number", s => { s.allow[0].ruling = "no governing decision"; }],
    ["missing-cause", s => { delete s.allow[0].cause; }],
    ["missing-trigger", s => { delete s.allow[0].removalTrigger; }],
    ["mixed-scope-and-scalar", s => { s.allow[0].state = "hover"; }],
    ["mixed-pixels", s => { s.allow[0].pixels = { "w412-touch-dpr1-s1": { v138Size: "10x10", kitSize: "10x10", v138Sha256: "a".repeat(64), kitSha256: "b".repeat(64) } }; }],
    ["reason-on-named", s => { s.allow[0].kind = "named"; }],
  ]) {
    const bad = baseSpec();
    mutate(bad);
    assert.throws(() => validateComponent(bad, "j3field", { strictAllowances: true }), Refusal, label);
    // a2.5 / a2.6: default validateComponent (non-strict) also rejects non-restricting scopes and missing Analyst A-numbers on not-comparable.
    if (["noop-touch-scope", "noop-widths-scope", "noop-all-states-scope", "ruling-no-a-number"].includes(label)) {
      assert.throws(() => validateComponent(bad, "j3field"), Refusal, `default validateComponent ${label}`);
    }
  }

  // a1.3: v138Open getter/accessor rejected by validateComponent, and notComparableFor rejects getters without invoking them.
  {
    const badGetter = baseSpec();
    let triggerReads = 0;
    const openObj = {};
    Object.defineProperty(openObj, "trigger", {
      enumerable: true,
      get() { triggerReads += 1; return triggerReads <= 2 ? "#example button" : ""; },
    });
    badGetter.states.hover.v138Open = openObj;
    assert.throws(() => validateComponent(badGetter, "j3field", { strictAllowances: true }), Refusal, "v138Open getter must fail");
    assert.equal(triggerReads, 0, "validateComponent must inspect descriptors without invoking v138Open getters");

    let reasonReads = 0;
    const getterNc = {
      id: "getter-nc",
      kind: "not-comparable",
      ruling: "Analyst A133: getter test",
      cause: "Getter test",
      removalTrigger: "permanent",
      scope: { states: ["hover"], widths: [412], touch: [true] },
    };
    Object.defineProperty(getterNc, "reason", {
      enumerable: true,
      get() { reasonReads += 1; return "not comparable: getter"; },
    });
    const probeCap = { state: "hover", profile: { width: 412, touch: true, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } };
    assert.equal(notComparableFor([getterNc], probeCap), null);
    assert.equal(reasonReads, 0, "notComparableFor must reject getter entries without invoking getters");
  }

  // a1.4: judge() and notComparableFor() reject missing cause/removalTrigger, empty scope, wildcard state, or mixed scope+scalar.
  {
    const probeCap = { state: "hover", profile: { width: 412, touch: true, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } };
    for (const [label, badEntry] of [
      ["missing-cause", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", removalTrigger: "permanent", scope: { states: ["hover"] } }],
      ["missing-trigger", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", scope: { states: ["hover"] } }],
      ["empty-scope", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", removalTrigger: "permanent", scope: {} }],
      ["noop-touch-scope", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", removalTrigger: "permanent", scope: { touch: [true, false] } }],
      ["noop-dprs-scope", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", removalTrigger: "permanent", scope: { dprs: [1, 1.25, 1.5, 2] } }],
      ["ruling-no-a-number", { kind: "not-comparable", reason: "not comparable: test", ruling: "no governing decision", cause: "x", removalTrigger: "permanent", scope: { states: ["hover"], widths: [412], touch: [true] } }],
      ["wildcard-state-only", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", removalTrigger: "permanent", state: "*" }],
      ["mixed-scope-scalar", { kind: "not-comparable", reason: "not comparable: test", ruling: "Analyst A133: x", cause: "x", removalTrigger: "permanent", scope: { states: ["hover"] }, touch: true }],
    ]) {
      assert.equal(notComparableFor([badEntry], probeCap), null, `notComparableFor must reject ${label}`);
      const resBad = judge([{ ...probeCap }], [badEntry], ["hover"]);
      assert.equal(resBad.pass, false, `judge must reject ${label}`);
    }
  }

  // 4. notComparableFor matches scoped touch captures and never matches desktop captures.
  const spec = baseSpec();
  const touchCap = { state: "hover", profile: { width: 412, touch: true, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } };
  const deskCap = {
    state: "hover",
    profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
    differences: [],
    pixels: { changed: 0, v138Size: "156x30", kitSize: "156x30", v138Sha256: "a".repeat(64), kitSha256: "a".repeat(64) },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
  };
  assert.equal(notComparableFor(spec.allow, touchCap)?.id, "a133-touch-sheet-vs-static");
  assert.equal(notComparableFor(spec.allow, deskCap), null);

  // a1.6 & a2.1: declared not-comparable exclusion must NEVER mask an already-recorded capture error,
  // even when notComparable metadata was already attached from an earlier pass (verdict, counts, and Markdown must FAIL).
  {
    const errCap = {
      state: "hover",
      profile: { width: 412, touch: true, dpr: 1, scale: 1 },
      error: "v1.38 requests blocked or failed: http://127.0.0.1/bad (HTTP 500)",
      notComparable: { reason: "not comparable: kit phone sheet vs v1.38 static specimen (A133)", ruling: "Analyst A133: touch phone sheet vs v1.38 static specimen" },
      differences: [],
      pixels: { changed: 0 },
    };
    const deskCopy = { ...deskCap };
    const okNcCap = { state: "hover", profile: { width: 412, touch: true, dpr: 2, scale: 1 }, differences: [], pixels: { changed: 0 } };
    const resErr = judge([deskCopy, okNcCap, errCap], spec.allow, ["hover"]);
    assert.equal(resErr.pass, false);
    assert.equal(errCap.status, "FAIL");
    assert.equal(errCap.pass, false);
    assert.equal(errCap.notComparable, undefined);
    const mdErr = summaryMarkdown({
      component: spec,
      options: { widths: [1440, 412], dprs: [1, 2], scales: [1], touch: true },
      states: ["hover"],
      captures: [deskCopy, okNcCap, errCap],
      verdict: resErr,
      browser: "160.0.8195.19",
    });
    assert.match(mdErr, /Result: \*\*FAIL\*\*, 1 of 3 captures pass, 1 not comparable: kit phone sheet vs v1\.38 static specimen \(A133\), 1 fail\./);
    assert.match(mdErr, /\| hover \| w412-touch-dpr1-s1 \| – \| – \| – \| error: v1\.38 requests blocked or failed.*\| FAIL \|/);
    const declSection = mdErr.slice(mdErr.indexOf("## Not comparable (declared exclusions)"));
    assert.doesNotMatch(declSection, /w412-touch-dpr1-s1/);
  }

  // 5. judge() exempts scoped capture without counting it as pass, preserves custom reason in summaryMarkdown,
  //    separates declared exclusions from A32.4 overflow in detail sections (a1.8), and fails on zero comparable or overlapping pin.
  const overflowCap = {
    state: "hover",
    profile: { width: 412, touch: false, dpr: 1, scale: 2 },
    differences: [],
    pixels: { changed: 0 },
    notComparable: new parityLib.CropOverflow("v138", parityLib.cropBox({ x: -4, y: 0, width: 420, height: 100 }, { width: 412, height: 900 }, 0)),
  };
  const res = judge([deskCap, touchCap, overflowCap], spec.allow, ["hover"]);
  assert.equal(res.pass, true);
  assert.equal(deskCap.pass, true);
  assert.equal(touchCap.pass, false);
  assert.equal(touchCap.status, "not comparable: kit phone sheet vs v1.38 static specimen (A133)");
  assert.equal(touchCap.notComparable.reason, "not comparable: kit phone sheet vs v1.38 static specimen (A133)");
  const md = summaryMarkdown({
    component: spec,
    options: { widths: [1440, 412], dprs: [1], scales: [1, 2], touch: true },
    states: ["hover"],
    captures: [deskCap, touchCap, overflowCap],
    verdict: res,
    browser: "160.0.8195.19",
  });
  assert.match(md, /1 of 3 captures pass, 1 not comparable: kit phone sheet vs v1\.38 static specimen \(A133\), 1 not comparable \(crop exceeds viewport\)\./);
  assert.match(md, /\| hover \| w412-touch-dpr1-s1 \| – \| – \| – \| – \| not comparable: kit phone sheet vs v1\.38 static specimen \(A133\) \|/);
  assert.match(md, /## Not comparable \(crop exceeds viewport\)/);
  assert.match(md, /\| hover \| w412-dpr1-s2 \| v138 \| 420x100 \| 412x900 \|/);
  assert.match(md, /## Not comparable \(declared exclusions\)/);
  assert.match(md, /\| hover \| w412-touch-dpr1-s1 \| not comparable: kit phone sheet vs v1\.38 static specimen \(A133\) \| Analyst A133: touch phone sheet vs v1\.38 static specimen \|/);
  const overflowSection = md.slice(md.indexOf("## Not comparable (crop exceeds viewport)"), md.indexOf("## Not comparable (declared exclusions)"));
  assert.doesNotMatch(overflowSection, /w412-touch-dpr1-s1/);

  // Zero comparable captures still fails.
  const onlyNc = [{ state: "hover", profile: { width: 412, touch: true, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } }];
  const resAllNc = judge(onlyNc, spec.allow, ["hover"]);
  assert.equal(resAllNc.pass, false);
  assert.ok(resAllNc.problems.some(p => /Zero comparable specimens/i.test(p)));

  // Overlapping pixel pin on a declared not-comparable capture still fails.
  const withOverlapPin = [
    ...spec.allow,
    {
      id: "bad-overlap-pin",
      ruling: "Analyst A99: invalid overlap",
      cause: "Should fail because capture is not comparable.",
      removalTrigger: "permanent",
      state: "hover",
      pixels: { "w412-touch-dpr1-s1": { v138Size: "10x10", kitSize: "10x10", v138Sha256: "a".repeat(64), kitSha256: "b".repeat(64) } },
    },
  ];
  const resOverlap = judge([{ ...deskCap }, { ...touchCap, notComparable: undefined }], withOverlapPin, ["hover"]);
  assert.equal(resOverlap.pass, false);
  assert.ok(resOverlap.problems.some(p => /Cannot pin a not-comparable capture/i.test(p)));
});

test("A168: live sheet crops are the exact border box on all 20 touch profiles, fractional 0.8 edges included", () => {
  const { cropBox, profiles, MARGIN } = parityLib;
  const viewport = { width: 412, height: 915 };
  const matrix = profiles({ widths: [], touch: true, dprs: [1, 1.25, 1.5, 2], scales: [0.8, 1, 1.15, 1.3, 2] });
  assert.equal(matrix.length, 20);
  for (const profile of matrix) {
    const x = profile.scale === 0.8 ? 8.40625 : 0;
    const sheet = { x, y: 726, width: 412 - 2 * x, height: 189 };
    assert.deepEqual(cropBox({ ...sheet }, viewport, 0, sheet), { clip: sheet }, parityLib.profileName(profile));
    // No fractional drift, content clipping, detached sheet or page margin is excused.
    for (const change of [{ x: x + 1 / 64 }, { width: sheet.width - 1 }, { y: 725 }]) {
      assert.throws(() => cropBox({ ...sheet, ...change }, viewport, 0, sheet), /sheet/);
    }
    assert.throws(() => cropBox(sheet, viewport, MARGIN, sheet), /sheet/);
  }
  const clipped = { x: -1, y: 726, width: 412, height: 189 };
  assert.throws(() => cropBox(clipped, viewport, 0, clipped), /sheet/);
  const floating = { x: 0, y: 700, width: 412, height: 189 };
  assert.throws(() => cropBox(floating, viewport, 0, floating), /sheet/);
});

test("A168: a live sheet's paint must be contained and its scrim is compared by value", () => {
  const { evaluateSheetPaint, compareBackdrops, judge } = parityLib;
  const rect = { x: 8.40625, y: 726, width: 395.1875, height: 189 };
  const snapshot = (change = {}) => ({
    popoverOpen: true, backdropClear: false, nestedBackdropsClear: true, boxShadow: "none", outlineStyle: "none",
    filter: "none", textShadow: "none", beforeContent: "none", afterContent: "none", overflowX: "hidden",
    overflowY: "hidden", overflowClipMargin: "0px", clientWidth: 393, clientHeight: 187, scrollWidth: 393, scrollHeight: 187,
    rect: { left: 8.40625, top: 726, right: 403.59375, bottom: 915 }, descendants: [], ...change,
  });
  const ink = left => ({
    label: "button", paints: true, clippedByPanel: true, scrollOverflowsOutsidePanel: false, boxShadow: "none",
    outlineStyle: "none", filter: "none", textShadow: "none", beforeContent: "none", afterContent: "none",
    paintedRect: { left, top: 740, right: 380, bottom: 760 },
  });
  const check = change => evaluateSheetPaint(snapshot(change), { expectedRect: rect }).eligible;
  assert.equal(check(), true);
  assert.equal(check({ descendants: [ink(21)] }), true);
  for (const change of [
    { nestedBackdropsClear: false }, { nestedBackdropsClear: undefined }, { boxShadow: "rgb(0, 0, 0) 0px 2px 4px 0px" },
    { outlineStyle: "solid" }, { popoverOpen: false }, { rect: { left: 8.5, top: 726, right: 403.59375, bottom: 915 } },
    // Between the rounded-out and the real edge.
    { descendants: [ink(8.2)] }, { descendants: null }, { rect: null },
  ]) assert.equal(check(change), false, JSON.stringify(change));
  assert.equal(evaluateSheetPaint(null, { expectedRect: rect }).eligible, false);

  const scrim = { display: "block", "background-color": "rgba(0, 0, 0, 0.6)", "background-image": "none", opacity: "1", filter: "none", "backdrop-filter": "none",
    "box-shadow": "none", "outline-style": "none", content: "none", "border-width": "0px 0px 0px 0px", "border-image-source": "none" };
  assert.deepEqual(compareBackdrops(scrim, { ...scrim }), []);
  assert.equal(compareBackdrops(scrim, { ...scrim, "box-shadow": "rgb(0, 0, 0) 0px 0px 4px 0px", "border-width": "1px 0px 0px 0px" }).length, 2);
  assert.deepEqual(compareBackdrops(scrim, { ...scrim, "background-color": "rgba(0, 0, 0, 0.65)" }),
    [{ part: "::backdrop", property: "background-color", v138: "rgba(0, 0, 0, 0.6)", kit: "rgba(0, 0, 0, 0.65)" }]);
  assert.equal(compareBackdrops(scrim, { ...scrim, opacity: "0.5" }).length, 1);
  assert.equal(compareBackdrops(undefined, undefined).length, 11);
  // An unruled scrim difference fails the capture; only the exact D-055 pair is allowed.
  const allow = [{ ruling: "A12", removalTrigger: "permanent", cause: "D-055", id: "scrim", state: "example", touch: true,
    part: "::backdrop", property: "background-color", v138: "rgba(0, 0, 0, 0.6)", kit: "rgba(0, 0, 0, 0.65)" }];
  const capture = kit => ({
    state: "example", profile: { width: 412, touch: true, dpr: 1, scale: 1 }, pixels: { changed: 0 },
    differences: compareBackdrops(scrim, { ...scrim, "background-color": kit }),
  });
  assert.equal(judge([capture("rgba(0, 0, 0, 0.65)")], allow, ["example"]).pass, true);
  assert.equal(judge([capture("rgba(0, 0, 0, 0.7)")], allow, ["example"]).pass, false);
});

// The ten sheet pins J3Menu carried until #586 made them unnecessary (A283), kept as examples of the rule.
const A168_SHEET_PINS = Object.entries({
  "w412-touch-dpr1.25-s0.8": { v138Size: "494x236", kitSize: "494x236", changed: 1939, v138Sha256: "f0c0821ac5fc524171c304e84aa0d50a7fe5094152f2e1e854adbba7e74b9ae4", kitSha256: "b7cda52e823bf98aebead0fcd1bba7db31b2187c0295a6e125fe5a0d2ec2fe96" },
  "w412-touch-dpr1.25-s1": { v138Size: "515x236", kitSize: "515x236", changed: 2329, v138Sha256: "c77a02610f023f6703cecba890d4bdedcc952524b21e5be7dcc5eb035b1d1a17", kitSha256: "ebcc24c6c3f8947114ecb9e70c78cc6a7ba02e520a206eb3f027c9cf9cb02cad" },
  "w412-touch-dpr1.25-s1.15": { v138Size: "515x236", kitSize: "515x236", changed: 1868, v138Sha256: "1e82b6331a0a24a7c862ee1ec244689455f20627bb1f0b34227d5b1548c39c2d", kitSha256: "51dc54eccf8f905d88071c3102747587bf9dc241f598f81a91aabc440c0f09e2" },
  "w412-touch-dpr1.25-s1.3": { v138Size: "515x236", kitSize: "515x236", changed: 3814, v138Sha256: "a7b5b7627c02f8b9b28f4fdd359ac63d7c960d7871efbdcf4f9ce8cb44c06b07", kitSha256: "36b056b2a8ff1d0cb522cb65948bdaf12caa51af35ca4b4b2c9c8596c9415f96" },
  "w412-touch-dpr1.25-s2": { v138Size: "515x236", kitSize: "515x236", changed: 1891, v138Sha256: "5fb7ba370979be63ac85214a7684e21de1c871f29c69458a566791e55d3a1a68", kitSha256: "9153075154251c0bcbc3b0dd7218d3e0874c8a750682d25e14085dfb1787fb08" },
  "w412-touch-dpr1.5-s0.8": { v138Size: "593x284", kitSize: "593x284", changed: 4994, v138Sha256: "b3057f42583265f338e757eda406048ec7ffbda6c250c5151f93f2e2ce5e7beb", kitSha256: "e91f100d24e34692e575989aa81cd092210ff0540110c4e9742f26d0692cb477" },
  "w412-touch-dpr1.5-s1": { v138Size: "618x284", kitSize: "618x284", changed: 4727, v138Sha256: "b0809478d3f23824ff3ca8643eb380e275c8182cda28f1a3bc36c731ada396df", kitSha256: "cc38d00ead5345bd3bec640b453a69b9a8c52171ce90099eb2bdb3afd8f45ec0" },
  "w412-touch-dpr1.5-s1.15": { v138Size: "618x284", kitSize: "618x284", changed: 3825, v138Sha256: "2b5cac56d213fbb652dd0f5ba5dc559ea21bf3903f9aad1fbe3532011eec9ae3", kitSha256: "a7566aa980453d4db7e360cd98e33884ec410c460f2cdc9ebccfe63f4232e02b" },
  "w412-touch-dpr1.5-s1.3": { v138Size: "618x284", kitSize: "618x284", changed: 5901, v138Sha256: "5ec74845c661b1b59040fdf921c784aaab5719b4f41dde60849135cd67132aae", kitSha256: "804e63333887d1e2dd326c4ade921ca3411c9fda224982b53c1857e38a820a9c" },
  "w412-touch-dpr1.5-s2": { v138Size: "618x284", kitSize: "618x284", changed: 5514, v138Sha256: "488512cb7a3b5e64d2fc7431ffcd427c8e65213956f45923ee23961f0b06aaa7", kitSha256: "27449306b2f05ad0ff4982d8230e42875b81650e30463db62f51a489f13b58d1" },
}).map(([name, pin]) => ({
  id: `a168-example-${name}`, ruling: "Analyst A168", cause: "A168: fractional-DPR raster of a live phone sheet", removalTrigger: "permanent",
  state: "example", pixels: { [name]: pin },
}));

test("A168: a sheet pin accepts its capture together with the ruled scrim, and nothing else (#524 review a3.1)", async () => {
  const { judge, profileName, profiles } = parityLib;
  const { default: menu } = await import("../packages/ui/tests/parity/j3menu.mjs");
  const scrim = menu.allow.find(entry => entry.id === "a12-touch-sheet-scrim");
  const pins = A168_SHEET_PINS;
  assert.equal(pins.length, 10);
  const matrix = profiles({ widths: [], touch: true, dprs: [1.25, 1.5], scales: [0.8, 1, 1.15, 1.3, 2] });
  for (const entry of pins) {
    const [[name, pin]] = Object.entries(entry.pixels);
    const profile = matrix.find(candidate => profileName(candidate) === name);
    assert.ok(profile, name);
    const run = ({ kit = scrim.kit, ...pixels } = {}) => judge([{
      state: "example", profile, facts: { valuesEqual: false, rectsEqual: true },
      pixels: { ...pin, maxChannelDelta: 233, ...pixels },
      differences: [{ part: "::backdrop", property: "background-color", v138: scrim.v138, kit }],
    }], [scrim, entry], ["example"]).pass;
    assert.equal(run(), true, name);
    for (const change of [{ kit: "rgba(0, 0, 0, 0.7)" }, { kitSha256: "0".repeat(64) }, { v138Sha256: "0".repeat(64) }, { changed: pin.changed + 1 }]) {
      assert.equal(run(change), false, `${name} ${JSON.stringify(change)}`);
    }
  }
});

test("A141: zero-margin crop for v138Open live top-layer popover requires paint containment on both sides (#451)", () => {
  const { cropBox, collectZeroMarginPaintSnapshot, evaluateZeroMarginPaint, isWholeDevicePixelOrigin, chooseCropMargin, MARGIN } = parityLib;

  // 1. cropBox supports explicit margin=0 (exact panel box, e.g. 412x189 phone sheet on 412x915 viewport) and rejects negative/NaN.
  const sheetRect = { x: 0, y: 726, width: 412, height: 189 };
  const sheetViewport = { width: 412, height: 915 };
  assert.equal(cropBox(sheetRect, sheetViewport).overflow, true);
  assert.deepEqual(cropBox(sheetRect, sheetViewport, 0), { clip: sheetRect });
  assert.throws(() => cropBox(sheetRect, sheetViewport, -1), RangeError);
  assert.throws(() => cropBox(sheetRect, sheetViewport, Number.NaN), RangeError);

  const cleanSnapshot = () => ({
    popoverOpen: true,
    backdropClear: true,
    boxShadow: "none",
    outlineStyle: "none",
    filter: "none",
    textShadow: "none",
    beforeContent: "none",
    afterContent: "none",
    overflowX: "hidden",
    overflowY: "hidden",
    overflowClipMargin: "0px",
    clientWidth: 410,
    clientHeight: 187,
    scrollWidth: 410,
    scrollHeight: 187,
    rect: { left: 0, top: 726, right: 412, bottom: 915 },
    descendants: [
      { label: "div.j3-popover-scrim", paints: false },
      {
        label: "button.j3-menu-item",
        paints: true,
        clippedByPanel: true,
        paintedRect: { left: 12, top: 734, right: 400, bottom: 758 },
        scrollOverflowsOutsidePanel: false,
        boxShadow: "none",
        outlineStyle: "none",
        filter: "none",
        textShadow: "none",
        beforeContent: "none",
        afterContent: "none",
      },
    ],
  });

  // 2. Clean live top-layer popover (including non-painting transparent sheet scrim) passes with exact rect & alignment.
  const ok = evaluateZeroMarginPaint(cleanSnapshot(), { expectedRect: sheetRect, placementWhole: true });
  assert.equal(ok.eligible, true);
  assert.deepEqual(ok.reasons, []);

  // 3. Every A141 condition failure (including a1.1, a1.2, a1.5, a2.3 regressions) makes eligible=false.
  const failCases = [
    ["not-popover-open", s => { s.popoverOpen = false; }],
    ["panel-box-shadow", s => { s.boxShadow = "rgba(0, 0, 0, 0.4) 0px 2px 8px 0px"; }],
    ["panel-outline", s => { s.outlineStyle = "solid"; }],
    ["panel-filter-drop-shadow", s => { s.filter = "drop-shadow(0px 2px 4px rgb(0, 0, 0))"; }],
    ["panel-text-shadow", s => { s.textShadow = "rgb(0, 0, 0) 0px 1px 2px"; }],
    ["panel-before", s => { s.beforeContent = '""'; }],
    ["panel-after", s => { s.afterContent = '""'; }],
    ["panel-overflow-clip-margin", s => { s.overflowX = "clip"; s.overflowClipMargin = "8px"; }],
    ["panel-empty-overflow-clip-margin", s => { s.overflowClipMargin = ""; }],
    ["panel-unknown-overflowX", s => { s.overflowX = "bogus"; s.scrollWidth = 500; }],
    ["missing-clientWidth", s => { delete s.clientWidth; s.overflowX = "visible"; s.scrollWidth = 500; }],
    ["non-finite-scrollHeight", s => { s.scrollHeight = Number.NaN; }],
    ["missing-overflowX", s => { delete s.overflowX; }],
    ["fractional-rect-width", s => { s.rect = { left: 0, top: 726, right: 412.5, bottom: 915 }; }],
    ["unclipped-panel-scroll-x", s => { s.overflowX = "visible"; s.scrollWidth = 430; }],
    ["unclipped-panel-scroll-y", s => { s.overflowY = "visible"; s.scrollHeight = 200; }],
    ["descendant-missing-paints", s => { delete s.descendants[1].paints; }],
    ["descendant-missing-clippedByPanel", s => { delete s.descendants[1].clippedByPanel; }],
    ["descendant-clipped-missing-paint-styles", s => { delete s.descendants[1].boxShadow; delete s.descendants[1].filter; }],
    ["descendant-paints-outside", s => { s.descendants[1].paintedRect = { left: -2, top: 734, right: 400, bottom: 758 }; }],
    ["descendant-unclipped-scroll", s => { s.descendants[1].scrollOverflowsOutsidePanel = true; }],
    ["descendant-unclipped-shadow", s => { s.descendants[1].clippedByPanel = false; s.descendants[1].boxShadow = "rgb(0, 0, 0) 0px 2px 4px 0px"; }],
    ["descendant-unclipped-outline", s => { s.descendants[1].clippedByPanel = false; s.descendants[1].outlineStyle = "solid"; }],
    ["descendant-unclipped-filter", s => { s.descendants[1].clippedByPanel = false; s.descendants[1].filter = "drop-shadow(0px 2px 4px black)"; }],
    ["descendant-unclipped-text-shadow", s => { s.descendants[1].clippedByPanel = false; s.descendants[1].textShadow = "rgb(0, 0, 0) 0px 1px 2px"; }],
    ["descendant-unclipped-missing-filter", s => { s.descendants[1].clippedByPanel = false; delete s.descendants[1].filter; }],
    ["descendant-unclipped-before", s => { s.descendants[1].clippedByPanel = false; s.descendants[1].beforeContent = '""'; }],
  ];
  for (const [label, mutate] of failCases) {
    const snap = cleanSnapshot();
    mutate(snap);
    const res = evaluateZeroMarginPaint(snap, { expectedRect: sheetRect, placementWhole: true });
    assert.equal(res.eligible, false, `expected ineligible for ${label}`);
    assert.ok(res.reasons.length > 0, `expected reason for ${label}`);
  }

  // a1.2 / a2.3 / a2.4: omitted placementWhole, partial/missing expectedRect, rect drift, and post-input fractional device-pixel origin fail closed.
  assert.equal(evaluateZeroMarginPaint(cleanSnapshot()).eligible, false);
  assert.equal(evaluateZeroMarginPaint(cleanSnapshot(), { expectedRect: sheetRect }).eligible, false);
  assert.equal(evaluateZeroMarginPaint(cleanSnapshot(), { expectedRect: { x: 0, y: 726 }, placementWhole: true }).eligible, false);
  assert.equal(evaluateZeroMarginPaint(cleanSnapshot(), { expectedRect: sheetRect, placementWhole: false }).eligible, false);
  assert.equal(evaluateZeroMarginPaint(cleanSnapshot(), { expectedRect: { x: 0, y: 727, width: 412, height: 189 }, placementWhole: true }).eligible, false);
  assert.equal(isWholeDevicePixelOrigin({ x: 24, y: 400, width: 186, height: 131 }, 1.25), true);
  assert.equal(isWholeDevicePixelOrigin({ x: 25, y: 400, width: 186, height: 131 }, 1.25), false);

  // a1.1: DOM collector catches drop-shadow filter, unclipped text-shadow, overflow-clip-margin, and ordinary child of a nested top-layer popover.
  {
    const baseStyle = {
      display: "block", visibility: "visible", position: "static",
      backgroundColor: "rgba(0, 0, 0, 0)", backgroundImage: "none",
      borderTopWidth: "0px", borderRightWidth: "0px", borderBottomWidth: "0px", borderLeftWidth: "0px",
      boxShadow: "none", outlineStyle: "none", filter: "none", textShadow: "none",
      overflowX: "visible", overflowY: "visible", overflowClipMargin: "0px",
    };
    const makeNode = (opts) => {
      const node = {
        localName: opts.tag ?? "div",
        id: opts.id ?? "",
        classList: opts.classes ?? [],
        parentElement: opts.parent ?? null,
        childNodes: opts.text ? [{ nodeType: 3, textContent: opts.text }] : [],
        clientLeft: opts.clientLeft ?? 0,
        clientTop: opts.clientTop ?? 0,
        clientWidth: opts.clientWidth ?? (opts.rect.right - opts.rect.left),
        clientHeight: opts.clientHeight ?? (opts.rect.bottom - opts.rect.top),
        scrollWidth: opts.scrollWidth ?? (opts.rect.right - opts.rect.left),
        scrollHeight: opts.scrollHeight ?? (opts.rect.bottom - opts.rect.top),
        matches: sel => sel === ":popover-open" && Boolean(opts.popoverOpen),
        checkVisibility: () => true,
        getBoundingClientRect: () => ({ ...opts.rect }),
        _style: { ...baseStyle, ...opts.style },
        _before: opts.before ?? "none",
        _after: opts.after ?? "none",
        _all: [],
        querySelectorAll: () => node._all,
      };
      return node;
    };
    const gcs = (el, pseudo) => pseudo === "::before" ? { content: el._before } : pseudo === "::after" ? { content: el._after } : el._style;
    const env = { getComputedStyle: gcs, isHtmlElement: () => true };

    // Case A: child inside nested :popover-open popover escapes outer overflow:hidden panel and paints outside.
    const panel = makeNode({
      tag: "div", popoverOpen: true,
      rect: { left: 24, top: 400, right: 180, bottom: 531 },
      style: { position: "fixed", overflowX: "hidden", overflowY: "hidden" },
    });
    const nestedPop = makeNode({
      tag: "div", parent: panel, popoverOpen: true,
      rect: { left: 160, top: 400, right: 260, bottom: 500 },
      style: { position: "fixed", backgroundColor: "rgb(0, 0, 0)" },
    });
    const nestedChild = makeNode({
      tag: "span", parent: nestedPop, text: "Submenu item",
      rect: { left: 170, top: 410, right: 250, bottom: 430 },
    });
    panel._all = [nestedPop, nestedChild];
    const expectedPanelRect = { x: 24, y: 400, width: 156, height: 131 };
    const snapNested = collectZeroMarginPaintSnapshot(panel, env);
    assert.equal(snapNested.descendants[1].clippedByPanel, false, "child of nested top-layer popover must not be clipped to outer panel");
    const evalNested = evaluateZeroMarginPaint(snapNested, { expectedRect: expectedPanelRect, placementWhole: true });
    assert.equal(evalNested.eligible, false);
    assert.ok(evalNested.reasons.some(r => /paints outside panel border box/i.test(r)));

    for (const selector of [":modal", ":fullscreen"]) {
      nestedPop._style.position = "absolute";
      nestedPop.matches = query => query === selector;
      const snapshot = collectZeroMarginPaintSnapshot(panel, {
        ...env, getComputedStyle: (el, pseudo) => pseudo === "::backdrop" ? { display: "none" } : gcs(el, pseudo),
      });
      assert.equal(snapshot.backdropClear, true);
      assert.equal(snapshot.descendants[0].clippedByPanel, false, selector);
      assert.equal(snapshot.descendants[1].clippedByPanel, false, selector);
      assert.equal(evaluateZeroMarginPaint(snapshot, { expectedRect: expectedPanelRect, placementWhole: true }).eligible, false);
    }

    // Case B: overflow: clip with non-zero overflow-clip-margin must NOT clip child to padding box.
    const clipPanel = makeNode({
      tag: "div", popoverOpen: true,
      rect: { left: 24, top: 400, right: 180, bottom: 531 },
      style: { position: "fixed", overflowX: "clip", overflowY: "clip", overflowClipMargin: "8px" },
    });
    const clipChild = makeNode({
      tag: "div", parent: clipPanel, text: "Overflow",
      rect: { left: 24, top: 400, right: 186, bottom: 420 },
    });
    clipPanel._all = [clipChild];
    const snapClipMargin = collectZeroMarginPaintSnapshot(clipPanel, env);
    assert.equal(snapClipMargin.descendants[0].clippedByPanel, false);
    const evalClipMargin = evaluateZeroMarginPaint(snapClipMargin, { expectedRect: expectedPanelRect, placementWhole: true });
    assert.equal(evalClipMargin.eligible, false);
    assert.ok(evalClipMargin.reasons.some(r => /overflow-clip-margin/i.test(r)));

    // Case C: panel drop-shadow filter and unclipped descendant text-shadow are both caught.
    const shadowPanel = makeNode({
      tag: "div", popoverOpen: true,
      rect: { left: 24, top: 400, right: 180, bottom: 531 },
      style: { position: "fixed", overflowX: "visible", overflowY: "visible", filter: "drop-shadow(0px 4px 6px black)" },
    });
    const textChild = makeNode({
      tag: "span", parent: shadowPanel, text: "Glow",
      rect: { left: 30, top: 410, right: 100, bottom: 430 },
      style: { textShadow: "rgb(255, 0, 0) 0px 0px 4px" },
    });
    shadowPanel._all = [textChild];
    const snapShadow = collectZeroMarginPaintSnapshot(shadowPanel, env);
    const evalShadow = evaluateZeroMarginPaint(snapShadow, { expectedRect: { x: 24, y: 400, width: 156, height: 131 }, placementWhole: true });
    assert.equal(evalShadow.eligible, false);
    assert.ok(evalShadow.reasons.some(r => /filter/i.test(r)));
    assert.ok(evalShadow.reasons.some(r => /text-shadow/i.test(r)));

    // Case D (a2.2): static overflow:hidden wrapper does NOT clip a position:absolute child whose containing block is the outer overflow:visible panel.
    const absPanel = makeNode({
      tag: "div", popoverOpen: true,
      rect: { left: 10, top: 400, right: 166, bottom: 531 },
      style: { position: "fixed", overflowX: "visible", overflowY: "visible" },
    });
    const staticWrap = makeNode({
      tag: "div", parent: absPanel,
      rect: { left: 10, top: 400, right: 166, bottom: 531 },
      style: { position: "static", overflowX: "hidden", overflowY: "hidden" },
    });
    const absChild = makeNode({
      tag: "div", parent: staticWrap, text: "Escaped",
      rect: { left: 8, top: 410, right: 80, bottom: 430 },
      style: { position: "absolute" },
    });
    absPanel._all = [staticWrap, absChild];
    const snapAbs = collectZeroMarginPaintSnapshot(absPanel, env);
    assert.equal(snapAbs.descendants[1].clippedByPanel, false, "static overflow:hidden wrapper must not clip position:absolute child");
    assert.equal(evaluateZeroMarginPaint(snapAbs, { expectedRect: { x: 10, y: 400, width: 156, height: 131 }, placementWhole: true }).eligible, false);

    staticWrap._style.position = "relative";
    staticWrap._style.display = "inline";
    const inlineSnap = collectZeroMarginPaintSnapshot(absPanel, env);
    assert.equal(inlineSnap.descendants[1].clippedByPanel, false, "inline containing block cannot clip overflow");

    staticWrap._style.position = "static";
    staticWrap._style.display = "block";
    const table = makeNode({ parent: staticWrap, rect: staticWrap.getBoundingClientRect(),
      style: { position: "absolute", display: "table" } });
    absChild.parentElement = table;
    absChild._style.position = "static";
    absPanel._all = [staticWrap, table, absChild];
    const tableSnap = collectZeroMarginPaintSnapshot(absPanel, env);
    assert.equal(tableSnap.descendants[2].clippedByPanel, false, "absolute table subtree escapes static wrapper");

    // Case E (a2.3): collector must NOT synthesize harmless defaults when filter/textShadow/overflowClipMargin are missing.
    const incompletePanel = makeNode({
      tag: "div", popoverOpen: true,
      rect: { left: 24, top: 400, right: 180, bottom: 531 },
      style: { position: "fixed", overflowX: "hidden", overflowY: "hidden", filter: undefined, textShadow: undefined, overflowClipMargin: undefined },
    });
    incompletePanel._all = [];
    const snapIncomplete = collectZeroMarginPaintSnapshot(incompletePanel, env);
    assert.equal(evaluateZeroMarginPaint(snapIncomplete, { expectedRect: { x: 24, y: 400, width: 156, height: 131 }, placementWhole: true }).eligible, false);
  }

  // 4. chooseCropMargin picks 0 ONLY when openedViaTrigger AND both sides pass; otherwise MARGIN (4).
  const fail = { eligible: false, reasons: ["panel box-shadow is 0 2px 4px black"] };
  assert.equal(chooseCropMargin({ openedViaTrigger: true, v138ZeroMargin: ok, kitZeroMargin: ok }), 0);
  assert.equal(chooseCropMargin({ openedViaTrigger: true, v138ZeroMargin: ok, kitZeroMargin: fail }), MARGIN);
  assert.equal(chooseCropMargin({ openedViaTrigger: true, v138ZeroMargin: fail, kitZeroMargin: ok }), MARGIN);
  assert.equal(chooseCropMargin({ openedViaTrigger: false, v138ZeroMargin: ok, kitZeroMargin: ok }), MARGIN);
});

test("A131(b): compareValues and valuesEqual compare sRGB colour values numerically (1/255 rounding, exact alpha) (#451)", () => {
  const { parseCssColorToSrgb, valuesEqual } = parityLib;
  assert.equal(typeof parseCssColorToSrgb, "function", "parseCssColorToSrgb must be exported");
  assert.equal(typeof valuesEqual, "function", "valuesEqual must be exported");

  // 1. Exact J3Checkbox invalid halo example from A131 (#219):
  //    rgba(229, 57, 53, 0.25) === color(srgb 0.898039 0.223529 0.207843 / 0.25)
  assert.deepEqual(parseCssColorToSrgb("rgba(229, 57, 53, 0.25)"), { r: 229, g: 57, b: 53, a: "0.25" });
  assert.deepEqual(parseCssColorToSrgb("color(srgb 0.898039 0.223529 0.207843 / 0.25)"), { r: 229, g: 57, b: 53, a: "0.25" });
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0.25)", "color(srgb 0.898039 0.223529 0.207843 / 0.25)"),
    true,
  );
  assert.equal(
    valuesEqual("color", "rgb(229, 57, 53)", "color(srgb 0.898039 0.223529 0.207843)"),
    true,
  );
  assert.equal(
    valuesEqual("border-top-color", "rgba(229, 57, 53, 1)", "color(srgb 0.898039 0.223529 0.207843 / 1)"),
    true,
  );
  assert.equal(
    valuesEqual("outline-color", "rgba(0, 0, 0, 0)", "transparent"),
    true,
  );
  assert.equal(
    valuesEqual("background-color", "color(srgb 0 0 0 / 0)", "transparent"),
    true,
  );
  // Space-separated rgb() and percentage syntax; unsupported colour spaces (srgb-linear, display-p3) fail closed.
  assert.equal(
    valuesEqual("color", "rgb(229 57 53 / 25%)", "rgba(229, 57, 53, 0.25)"),
    true,
  );
  assert.equal(parseCssColorToSrgb("color(srgb-linear 1 0 0 / 0.5)"), null);
  assert.equal(
    valuesEqual("color", "color(srgb-linear 1 0 0 / 0.5)", "rgba(255, 0, 0, 0.5)"),
    false,
  );

  // 2. Embedded colours in structured box-shadow compare numerically while keeping geometry/order exact.
  const v138Shadow = "rgba(229, 57, 53, 0.25) 0px 0px 0px 2px, inset rgba(0, 0, 0, 0.5) 0px 4px 12px 0px";
  const kitShadow = "color(srgb 0.898039 0.223529 0.207843 / 0.25) 0px 0px 0px 2px, inset color(srgb 0 0 0 / 0.5) 0px 4px 12px 0px";
  assert.equal(valuesEqual("box-shadow", v138Shadow, kitShadow), true);
  // Different shadow geometry or unsupported tokens in box-shadow fail closed.
  assert.equal(
    valuesEqual("box-shadow", v138Shadow, kitShadow.replace("2px", "3px")),
    false,
  );
  assert.equal(
    valuesEqual("box-shadow", "paint(transparent) 0px 0px 0px 2px", "paint(TRANSPARENT) 0px 0px 0px 2px"),
    false,
  );
  // a3.1 regression: box-shadow blur radius (3rd length) must be non-negative, while negative offsets (1st/2nd) and spread (4th) remain valid.
  assert.equal(
    valuesEqual("box-shadow", "rgb(255 0 0) 0px 0px -1px", "color(srgb 1 0 0) 0px 0px -1px"),
    false,
  );
  assert.equal(
    valuesEqual("box-shadow", "rgb(255 0 0) 0px 0px -0.5px 2px", "color(srgb 1 0 0) 0px 0px -0.5px 2px"),
    false,
  );
  assert.equal(
    valuesEqual("box-shadow", "rgb(255 0 0) -2px -3px 4px -1px", "color(srgb 1 0 0) -2px -3px 4px -1px"),
    true,
  );
  // background-image stays strictly exact string (never rewrites gradients, url(), u\72l(), paint(), or relative colours).
  assert.equal(
    valuesEqual(
      "background-image",
      "linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))",
      "linear-gradient(color(srgb 1 0 0), color(srgb 0 0 1))",
    ),
    false,
  );
  assert.equal(
    valuesEqual(
      "background-image",
      'url("data:text/plain,rgba(229, 57, 53, 0.25)")',
      'url("data:text/plain,color(srgb 0.898039 0.223529 0.207843 / 0.25)")',
    ),
    false,
  );
  assert.equal(
    valuesEqual(
      "background-image",
      "url(data:text/plain,a\\)transparent)",
      "url(data:text/plain,a\\)TRANSPARENT)",
    ),
    false,
  );
  assert.equal(
    valuesEqual(
      "background-image",
      "u\\72l(data:text/plain,transparent)",
      "u\\72l(data:text/plain,TRANSPARENT)",
    ),
    false,
  );
  assert.equal(
    valuesEqual("background-image", "paint(transparent)", "paint(TRANSPARENT)"),
    false,
  );
  assert.equal(
    valuesEqual(
      "background-image",
      "linear-gradient(color(from transparent srgb r g b), rgb(255, 0, 0))",
      "linear-gradient(color(from rgb(0 0 0 / 0) srgb r g b), rgb(255, 0, 0))",
    ),
    false,
  );

  // 3. Different colours (by even 1/255 channel or any alpha difference) MUST still fail.
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0.25)", "color(srgb 0.894118 0.223529 0.207843 / 0.25)"), // r=228 vs 229
    false,
  );
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0.25)", "color(srgb 0.901961 0.223529 0.207843 / 0.25)"), // r=230 vs 229
    false,
  );
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0.25)", "color(srgb 0.898039 0.223529 0.207843 / 0.26)"), // alpha 0.25 vs 0.26
    false,
  );
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0.25)", "color(srgb 0.898039 0.223529 0.207843 / 0.2501)"), // exact alpha required
    false,
  );
  assert.equal(
    valuesEqual("background-color", "rgba(229, 57, 53, 0)", "rgba(0, 0, 0, 0)"), // different RGB channels even at alpha 0
    false,
  );

  // a1.4, a1.5, a2.1 & a2.2 regressions: strict CSS Syntax 3 numbers/whitespace, exact BigInt alpha/gamut, srgb-linear fail-closed.
  assert.equal(parseCssColorToSrgb("rgb(1. 2 3)"), null);
  assert.equal(parseCssColorToSrgb("rgb(1\u00a02 3)"), null);
  assert.equal(valuesEqual("color", "rgb(1. 2 3)", "rgb(1 2 3)"), false);
  assert.equal(valuesEqual("color", "rgb(1\u00a02 3)", "rgb(1 2 3)"), false);
  assert.equal(valuesEqual("color", "rgb(229 57 53 / .7%)", "rgba(229, 57, 53, 0.007)"), true);
  assert.equal(valuesEqual("color", "rgba(229, 57, 53, 0.50000000000000001)", "rgba(229, 57, 53, 0.5)"), false);
  assert.equal(parseCssColorToSrgb("color(srgb 1.00000000000000001 0 0)"), null);
  assert.equal(valuesEqual("color", "color(srgb 1.00000000000000001 0 0)", "rgb(255 0 0)"), false);
  assert.equal(
    valuesEqual("color", "color(srgb-linear 0.00015176349177441874 0 0)", "color(srgb-linear 0.00015176349177441875 0 0)"),
    false,
  );

  // 4. Out-of-gamut, unsupported spaces, malformed syntax, and non-colour properties fail closed.
  assert.equal(parseCssColorToSrgb("color(srgb 1.2 0 0)"), null);
  assert.equal(parseCssColorToSrgb("color(srgb -0.1 0 0)"), null);
  assert.equal(parseCssColorToSrgb("color(srgb none 0 0)"), null);
  assert.equal(parseCssColorToSrgb("color(display-p3 1 0 0)"), null);
  assert.equal(parseCssColorToSrgb("rgba(256, 0, 0, 1)"), null);
  assert.equal(parseCssColorToSrgb("rgba(229, 57, 53, 1.5)"), null);
  assert.equal(parseCssColorToSrgb("rgb(100%, 0, 0)"), null);
  assert.equal(valuesEqual("color", "color(srgb 1.2 0 0)", "rgb(255, 0, 0)"), false);
  assert.equal(valuesEqual("font-family", "rgba(229, 57, 53, 0.25)", "color(srgb 0.898039 0.223529 0.207843 / 0.25)"), false);

  // 5. End-to-end compareValues + captureFacts.valuesEqual integration (J3Checkbox invalid scenario).
  const v138Vals = {
    box: {
      "border-top-width": "1px",
      "border-top-style": "solid",
      "border-top-color": "rgb(229, 57, 53)",
      "background-color": "rgba(229, 57, 53, 0.14)",
      "box-shadow": "rgba(229, 57, 53, 0.25) 0px 0px 0px 2px",
      "outline-style": "none",
    },
  };
  const kitValsSame = {
    box: {
      "border-top-width": "1px",
      "border-top-style": "solid",
      "border-top-color": "color(srgb 0.898039 0.223529 0.207843)",
      "background-color": "color(srgb 0.898039 0.223529 0.207843 / 0.14)",
      "box-shadow": "color(srgb 0.898039 0.223529 0.207843 / 0.25) 0px 0px 0px 2px",
      "outline-style": "none",
    },
  };
  const diffsSame = compareValues(v138Vals, kitValsSame);
  assert.deepEqual(diffsSame, []);
  const factsSame = parityLib.captureFacts(diffsSame, { box: { x: 0, y: 0, width: 16, height: 16 } }, { box: { x: 0, y: 0, width: 16, height: 16 } }, { changed: 0, maxChannelDelta: 0 });
  assert.equal(factsSame.valuesEqual, true);

  const kitValsDiff = {
    box: {
      ...kitValsSame.box,
      "box-shadow": "color(srgb 0.898039 0.223529 0.207843 / 0.3) 0px 0px 0px 2px",
    },
  };
  const diffsDiff = compareValues(v138Vals, kitValsDiff);
  assert.equal(diffsDiff.length, 1);
  assert.equal(diffsDiff[0].property, "box-shadow");
  assert.equal(diffsDiff[0].v138, v138Vals.box["box-shadow"]);
  assert.equal(diffsDiff[0].kit, kitValsDiff.box["box-shadow"]);
});

test("A133 direct Markdown cannot promote a stale exclusion or pass over an error", () => {
  const md = summaryMarkdown({
    component: field(), options: { widths: [412], dprs: [1], scales: [1] }, states: ["help"],
    captures: [{ state: "help", profile: { width: 412, dpr: 1, scale: 1 }, pass: true,
      status: "stale", notComparable: { reason: "stale" }, error: "blocked" }],
    verdict: { pass: true, problems: [] },
  });
  assert.match(md, /Result: \*\*FAIL\*\*, 0 of 1 captures pass, 1 fail/);
  assert.match(md, /error: blocked \| FAIL \|/);
  assert.doesNotMatch(md, /stale/);
});

test("A133 state-only scopes need a known larger component state set", () => {
  const allow = [{ kind: "not-comparable", scope: { states: ["help"] },
    reason: "not comparable: no reference", cause: "Missing reference", ruling: "Analyst A133", removalTrigger: "permanent" }];
  const cap = { state: "help", profile: { width: 412, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } };
  assert.equal(parityLib.notComparableFor(allow, cap), null);
  assert.ok(judge([{ ...cap }], allow, ["help"]).problems.some(p => /Invalid allow-list/.test(p)));
  assert.equal(parityLib.notComparableFor(allow, cap, { states: { help: {} } }), null);
  assert.ok(parityLib.notComparableFor(allow, cap, { states: { help: {}, rest: {} } }));
});

test("A133 stale exemptions and fabricated overflow cannot mask a pixel mismatch", () => {
  const cap = { state: "help", profile: { width: 412, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 } };
  for (const notComparable of [
    { reason: "not comparable: expired", ruling: "Analyst A133" },
    { reason: parityLib.NOT_COMPARABLE_OVERFLOW, side: "v138", clip: { x: 0, y: 0, width: 200, height: 80 }, viewport: { width: 412, height: 900 } },
  ]) {
    const stale = { ...cap, pixels: { changed: 3 }, notComparable };
    assert.equal(judge([{ ...cap }, stale], [], ["help"]).pass, false);
    assert.equal(stale.notComparable, undefined);
  }
});

test("A141 rejects a painting popover backdrop", () => {
  const root = { matches: () => true, getBoundingClientRect: () => ({ left: 0, top: 0, right: 20, bottom: 20 }),
    clientWidth: 20, clientHeight: 20, scrollWidth: 20, scrollHeight: 20, querySelectorAll: () => [] };
  const style = { boxShadow: "none", outlineStyle: "none", filter: "none", textShadow: "none",
    overflowX: "visible", overflowY: "visible", overflowClipMargin: "0px", content: "none" };
  const backdrop = { ...style, display: "block", backgroundColor: "black", backgroundImage: "none",
    backdropFilter: "none", borderImageSource: "none", borderTopWidth: "0px", borderRightWidth: "0px",
    borderBottomWidth: "0px", borderLeftWidth: "0px", content: "normal" };
  const snapshot = parityLib.collectZeroMarginPaintSnapshot(root, {
    getComputedStyle: (_, pseudo) => pseudo === "::backdrop" ? backdrop : style,
  });
  const result = parityLib.evaluateZeroMarginPaint(snapshot, { placementWhole: true, expectedRect: { x: 0, y: 0, width: 20, height: 20 } });
  assert.equal(result.eligible, false);
  assert.match(result.reasons.join(" "), /backdrop/);
  backdrop.backgroundColor = "rgba(0, 0, 0, 0)";
  const clear = parityLib.collectZeroMarginPaintSnapshot(root, {
    getComputedStyle: (_, pseudo) => pseudo === "::backdrop" ? backdrop : style,
  });
  assert.equal(parityLib.evaluateZeroMarginPaint(clear, {
    placementWhole: true, expectedRect: { x: 0, y: 0, width: 20, height: 20 },
  }).eligible, true);
});

test("A133 blank errors override stale passes, exclusions and shift attempts", () => {
  for (const error of ["", "   ", "blocked"]) {
    const c = { state: "help", profile: profile({}), error, pass: true, status: "pass",
      shiftAttempts: [{ pass: true, ruling: "stale shift" }], unexpected: [], differences: [], pixels: { changed: 0 } };
    const md = summaryMarkdown({ component: field(), options: { widths: [412], dprs: [1], scales: [1] },
      states: ["help"], captures: [c], verdict: { pass: true, problems: [] } });
    assert.match(md, /Result: \*\*FAIL\*\*, 0 of 1 captures pass, 1 fail/);
    assert.doesNotMatch(md, /stale shift/);
    assert.equal(parityLib.summarizeShiftCompares([c]).count, 0);
    assert.equal(judge([c], [], ["help"]).pass, false);
    assert.ok(c.error.trim());
  }
});

test("A133 classification never invokes live state getters or Proxy traps", () => {
  const allow = [{ kind: "not-comparable", state: "help", reason: "not comparable: no reference",
    cause: "No reference", ruling: "Analyst A133", removalTrigger: "permanent" }];
  const cap = capture("help", []);
  let reads = 0;
  for (const spec of [
    { get states() { reads++; return { help: {}, rest: {} }; } },
    { states: new Proxy({}, { ownKeys() { reads++; return []; } }) },
    new Proxy({}, { get() { reads++; return { help: {}, rest: {} }; } }),
  ]) {
    assert.equal(parityLib.notComparableFor(allow, cap, spec), null);
    assert.equal(judge([{ ...cap }], allow, ["help"], { spec }).pass, false);
    assert.equal(reads, 0);
  }
});

test("A32.4 overflow cannot coexist with comparison evidence", () => {
  const overflow = { reason: parityLib.NOT_COMPARABLE_OVERFLOW, side: "v138",
    clip: { x: 0, y: 0, width: 412, height: 960 }, viewport: { width: 412, height: 900 } };
  for (const extra of [{ pixels: { changed: 3 } }, { differences: [{}] }, { facts: {} },
    { record: { kit: {} } }, { pixels: { changed: 0, kitSha256: "a".repeat(64) } }, { artifact: true }]) {
    const c = { state: "rest", profile: profile({ width: 412 }), differences: [], pixels: { changed: 0 },
      notComparable: new parityLib.CropOverflow("v138", parityLib.cropBox(overflow.clip, overflow.viewport, 0)), ...extra };
    const images = new Map(c.artifact ? [[c, {}]] : []);
    assert.equal(judge([capture("rest", []), c], [], ["rest"], { images }).pass, false);
    assert.equal(c.notComparable, undefined);
  }
});

test("A141 nested top-layer backdrops count even when the nested node has no ink", () => {
  const nested = { matches: sel => sel === ":popover-open", localName: "div" };
  const root = { matches: () => true, querySelectorAll: () => [nested],
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 20, bottom: 20 }) };
  const style = { display: "block", content: "none", backgroundColor: "transparent", backgroundImage: "none",
    boxShadow: "none", outlineStyle: "none", filter: "none", textShadow: "none" };
  const snap = parityLib.collectZeroMarginPaintSnapshot(root, {
    getComputedStyle: (el, pseudo) => pseudo !== "::backdrop" ? style :
      el === root ? { display: "none" } : { ...style, backgroundColor: "black" },
  });
  assert.equal(snap.backdropClear, false);
});

test("A32.4 geometry copied into a capture is not a reference overflow result", () => {
  const c = { state: "rest", profile: profile({ width: 412 }), differences: [], pixels: { changed: 0 },
    notComparable: { reason: parityLib.NOT_COMPARABLE_OVERFLOW, side: "v138",
      clip: { x: 0, y: 0, width: 412, height: 960 }, viewport: { width: 412, height: 900 } } };
  assert.equal(judge([capture("rest", []), c], [], ["rest"]).pass, false);
});

test("A132/A170/A236/A251: only the listed components launch with --disable-skia-runtime-opts and --disable-partial-raster, for both v1.38 and kit (#512, #251)", () => {
  const flag = "--disable-skia-runtime-opts";
  const flagged = [
    "j3chatrow", "j3composer", "j3documentgallery", "j3funnel", "j3gantt", "j3graph", "j3heatmap", "j3milestonetrack",
    "j3uptimebar",
  ];
  const fullRaster = ["j3chatrow", "j3composer"];
  for (const id of flagged) {
    assert.deepEqual(parityLib.parityBrowserArgs(id), fullRaster.includes(id) ? [flag, "--disable-partial-raster"] : [flag], id);
  }
  const others = readdirSync(path.join(parityLib.repoRoot, "packages/ui/tests/parity"))
    .filter(name => name.endsWith(".mjs")).map(name => name.slice(0, -4)).filter(id => !flagged.includes(id) && !["j3chart", "j3sheetviewer", "j3textviewer"].includes(id));
  assert.deepEqual(parityLib.parityBrowserArgs("j3textviewer"), ["--disable-partial-raster"], "A256");
  assert.deepEqual(parityLib.parityBrowserArgs("j3sheetviewer"), ["--disable-partial-raster"], "A264");
  assert.deepEqual(parityLib.parityBrowserArgs("j3chart"), ["--disable-partial-raster"], "A478");
  for (const id of ["j3prose", "j3splitbutton", "j3nodechip"]) assert.ok(others.includes(id), id);
  for (const id of others) assert.deepEqual(parityLib.parityBrowserArgs(id), [], id);
  const src = readFileSync(path.join(parityLib.repoRoot, "scripts/tooling/parity.mjs"), "utf8");
  assert.match(src, /const browserArgs = parityBrowserArgs\(component\.id\);/, "parity.mjs must choose the arguments by component");
  assert.match(
    src,
    /chromium\.launch\(\{\s*headless:\s*true,\s*args:\s*browserArgs\s*\}\)/,
    "parity.mjs must pass the chosen arguments to chromium.launch()",
  );
  assert.match(src, /browser: browser\.version\(\), browserArgs,/, "parity.mjs must record browserArgs in environment");
});

test("A152 records each Markdown fence, line and title rule before and after the fence modifier", async () => {
  const { proseLayout } = await import("../scripts/tooling/parity.mjs");
  let corrected = true;
  const box = (y, height) => ({ getBoundingClientRect: () => ({ x: 15, y, width: 200, height }) });
  const fence = {
    ...box(40, 86),
    classList: {
      contains: name => name === "j3-prose-code--fence" && corrected,
      remove: () => { corrected = false; },
      add: () => { corrected = true; },
    },
    querySelectorAll: selector => selector === ".j3-code-line" ? [box(70, 20), box(90, 20)] : [box(41, corrected ? 28 : 29)],
  };
  const root = { ...box(30, 150), querySelectorAll: selector => selector === ".j3-prose-code" ? [fence] : [box(30, 10)] };
  const { before, after } = proseLayout(root, "kit");
  assert.equal(corrected, true);
  assert.deepEqual(after.fences[0].lines.map(line => line.y), [40, 60]);
  assert.equal(after.fences[0].box.y, 10);
  assert.equal(after.rules[0].y, 0);
  assert.equal(before.fences[0].bars[0].height, 29);
  assert.equal(after.fences[0].bars[0].height, 28);
});

test("A245: v138Remeasure sizes v1.38's thumb from the final table width, and only where a state asks", async () => {
  const { remeasureScrollAreas } = await import("../scripts/tooling/parity.mjs");
  // v1.38's ScrollArea: it sizes the thumb when its own box changes, not when the table widens inside it.
  const length = (client, total) => Number(((client - 32) * client / total).toPrecision(6));
  const scrollArea = ({ client = 374, first = 1460, final = 1462, style = null, observes = true, restores = true } = {}) => {
    let width = client;
    let seen = client;
    let css = style;
    const thumb = { style: { width: `${length(client, first)}px` }, parentElement: { classList: { contains: name => name === "across" } } };
    const restore = value => { css = value; if (restores) width = client; };
    return {
      thumb, css: () => css,
      frame() { if (observes && width !== seen) { seen = width; thumb.style.width = `${length(width, final)}px`; } },
      view: {
        get clientWidth() { return width; }, scrollWidth: final, clientHeight: 240, scrollHeight: 240, scrollLeft: 0, scrollTop: 0,
        getBoundingClientRect: () => ({ width }), getAttribute: () => css,
        setAttribute: (name, value) => restore(value), removeAttribute: () => restore(null),
        style: { setProperty: (name, value) => { width = parseFloat(value); } },
        parentElement: { querySelectorAll: () => [thumb] },
      },
    };
  };
  const areas = [];
  const run = (...list) => {
    areas.splice(0, areas.length, ...list);
    return remeasureScrollAreas({ querySelectorAll: () => list.map(area => area.view) }, ".viewport");
  };
  const before = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = next => { queueMicrotask(() => { for (const area of areas) area.frame(); next(); }); };
  try {
    const late = scrollArea();
    late.frame();
    assert.equal(late.thumb.style.width, "87.6082px", "without it, the late table leaves the old length");
    const styled = scrollArea({ style: "height: 9px", first: 1462 });
    assert.deepEqual(await run(late, styled), [
      { axis: "x", before: 87.6082, after: 87.4884, formula: 342 * 374 / 1462 },
      { axis: "x", before: 87.4884, after: 87.4884, formula: 342 * 374 / 1462 },
    ]);
    assert.equal(late.thumb.style.width, "87.4884px");
    assert.deepEqual([late.css(), styled.css()], [null, "height: 9px"], "the style comes back as it was");
    await assert.rejects(run(scrollArea({ observes: false })), /left the x thumb at 87\.6082 px/);
    await assert.rejects(run(scrollArea({ restores: false })), /changed the scroll area/);
    await assert.rejects(run(), /v138Remeasure \.viewport matched nothing/);
  } finally {
    globalThis.requestAnimationFrame = before;
  }

  const spec = await parityLib.loadComponent("j3sheetviewer");
  for (const v138Remeasure of ["", " ", 1, null]) {
    const broken = { ...spec, states: { ...spec.states, loading: { ...spec.states.loading, v138Remeasure } } };
    assert.throws(() => validateComponent(broken, "j3sheetviewer"), /state loading v138Remeasure must be a non-empty CSS selector/);
  }
  const asking = readdirSync(path.join(parityLib.repoRoot, "packages/ui/tests/parity")).filter(name => name.endsWith(".mjs") &&
    readFileSync(path.join(parityLib.repoRoot, "packages/ui/tests/parity", name), "utf8").includes("v138Remeasure"));
  assert.deepEqual(asking, ["j3documentviewer.mjs", "j3sheetviewer.mjs"], "A261, A245");
  const src = readFileSync(path.join(parityLib.repoRoot, "scripts/tooling/parity.mjs"), "utf8");
  assert.match(src, /if \(state\.v138Remeasure\) \{\s*const scrollThumbs = await page\.\$eval\(v138Selector, remeasureScrollAreas,/);
  assert.equal(src.match(/remeasureScrollAreas/g).length, 2, "defined once and used once, on v1.38's side only");
});

test("a visual viewport offset is cleared before a capture is measured, and one that stays is an error (#597)", () => {
  const { resetVisualViewport } = parityLib;
  const page = ({ top = 0, left = 0, scrollY = 0, stuck = false }) => {
    const calls = [];
    const win = {
      scrollX: 0, scrollY, visualViewport: { offsetTop: top, offsetLeft: left },
      scrollTo(x, y) { calls.push("scrollTo"); win.scrollX = x; win.scrollY = y; },
      document: { documentElement: { scrollIntoView() {
        calls.push("root");
        win.scrollY = 0;
        if (!stuck) Object.assign(win.visualViewport, { offsetTop: 0, offsetLeft: 0 });
      } } },
    };
    return { win, calls };
  };
  const still = page({ scrollY: 40 });
  assert.deepEqual(resetVisualViewport(null, still.win), { top: 0, left: 0 });
  assert.deepEqual(still.calls, [], "a page without an offset is not touched");
  const moved = page({ top: 3, scrollY: 40 });
  assert.deepEqual(resetVisualViewport(null, moved.win), { top: 3, left: 0 });
  assert.equal(moved.win.visualViewport.offsetTop, 0);
  assert.equal(moved.win.scrollY, 40, "the layout scroll position is kept");
  assert.deepEqual(resetVisualViewport(null, page({ left: 2 }).win), { top: 0, left: 2 });
  assert.throws(() => resetVisualViewport(null, page({ top: 3, stuck: true }).win), /visual viewport stays 0, 3 CSS px/);
});

test("both sides clear the visual viewport offset after the drive and before measuring (#597)", () => {
  const source = readFileSync(new URL("../scripts/tooling/parity.mjs", import.meta.url), "utf8");
  for (const [from, drive, measure] of [
    // v1.38's centring after focus scrolls again, so the offset is cleared after it.
    ["async function captureV138", 'if (how === "focus") { await centre();', "const result = await measure("],
    ["async function captureKit", "await drive(page, state.kit, how", "const result = await measure("],
  ]) {
    const body = source.slice(source.indexOf(from));
    const driven = body.indexOf(drive);
    const measured = body.indexOf(measure, driven);
    assert.ok(driven > 0 && measured > driven, from);
    assert.match(body.slice(driven, measured), /const visualOffset = await clearVisualViewport\(page\)/, from);
    assert.match(body.slice(measured, body.indexOf("\nasync function", measured)), /visualOffset \? \{ visualOffset \}/, `${from} records the offset`);
  }
});

test("A291: an orZero pin accepts its one exact second form or 0 changed pixels, and nothing else", () => {
  const v138Sha256 = "1".repeat(64);
  const kitSha256 = "2".repeat(64);
  const exact = { v138Size: "200x40", kitSize: "200x40", v138Sha256, kitSha256, changed: 56, maxChannelDelta: 7 };
  const entry = (value, extra = {}) => ({
    id: "a291-two-forms", ruling: "Analyst A291", cause: "The browser smooths one line in two ways.",
    removalTrigger: "permanent", state: "rest", pixels: { "w1024-dpr1-s1": value }, ...extra,
  });
  const capture = (pixels = {}, facts = {}) => {
    const all = { ...exact, ...pixels };
    return {
      state: "rest", profile: profile({ width: 1024, touch: false, dpr: 1, scale: 1 }), differences: [], pixels: all,
      facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: all.maxChannelDelta, ...facts },
    };
  };
  const zero = () => capture({ changed: 0, maxChannelDelta: 0, kitSha256: v138Sha256 });
  const orZero = [entry({ ...exact, orZero: true })];
  const validate = value => {
    const spec = field();
    spec.states = { rest: spec.states.help };
    spec.allow = [value];
    validateComponent(spec, "j3field", { strictAllowances: true });
  };
  validate(orZero[0]);

  const none = judge([zero()], orZero, ["rest"]);
  assert.equal(none.pass, true, none.problems.join("; "));
  assert.equal(none.stale.length, 0);
  assert.equal(judge([capture()], orZero, ["rest"]).pass, true);

  // Any third form fails, one with a channel delta of 1 as well.
  for (const [label, pixels, facts] of [
    ["kit checksum", { kitSha256: "3".repeat(64) }],
    ["v1.38 checksum", { v138Sha256: "3".repeat(64) }],
    ["count", { changed: 55 }],
    ["delta", { maxChannelDelta: 6 }],
    ["delta 1", { changed: 2, maxChannelDelta: 1, kitSha256: "3".repeat(64) }],
    ["size", { kitSize: "200x41" }],
    ["values", {}, { valuesEqual: false }],
    ["boxes", {}, { rectsEqual: false }],
  ]) assert.equal(judge([capture(pixels, facts)], orZero, ["rest"]).pass, false, label);

  // The same pin without orZero still goes stale at 0 changed pixels.
  const normal = judge([zero()], [entry(exact)], ["rest"]);
  assert.equal(normal.pass, false);
  assert.ok(normal.problems.some(p => /Stale allow-list entry/.test(p)));

  // Refused by the component check, and by judge() called directly.
  const without = key => Object.fromEntries(Object.entries({ ...exact, orZero: true }).filter(([name]) => name !== key));
  for (const [label, bad] of [
    ...["v138Sha256", "kitSha256", "changed", "maxChannelDelta"].map(key => [`no ${key}`, entry(without(key))]),
    ["not true", entry({ ...exact, orZero: false })],
    ["temporary", entry({ ...exact, orZero: true }, { removalTrigger: 539 })],
    ["with two v1.38 forms (A255)", entry({ ...exact, orZero: true, v138Sha256: [exact.v138Sha256, "9".repeat(64)] })],
    ["inside byRunnerClass", entry({ byRunnerClass: { aws: { ...exact, orZero: true } } })],
    ["beside byRunnerClass", entry({ orZero: true, byRunnerClass: { aws: exact } })],
  ]) {
    assert.throws(() => validate(bad), Refusal, label);
    assert.equal(judge([capture()], [bad], ["rest"], { runnerClass: "aws" }).pass, false, label);
  }
});
