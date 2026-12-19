import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  checkOutput, compareValues, judge, loadComponent, parseArgs, profileName, profiles, readReference, Refusal,
  REFERENCE_SHA256, validateComponent,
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
