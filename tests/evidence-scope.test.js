import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { repoRoot } from "../scripts/lib/fs.mjs";
import Reporter from "./evidence-reporter.mjs";

test("selected verification rejects invalid catalogue scopes without writing execution evidence", async (t) => {
  const errors = [];
  t.mock.method(console, "error", (...args) => errors.push(args.join(" ")));
  t.mock.method(console, "log", () => {});
  const files = ["test-results/evidence.json", "test-results/evidence-error.json"];
  const snapshot = () => files.map(file => existsSync(`${repoRoot}/${file}`) ? readFileSync(`${repoRoot}/${file}`, "utf8") : null);
  const before = snapshot();
  const scope = { component: "j3button", category: "enhancements", states: ["default", "disabled"], variants: ["default", "danger"], note: "Unit-test fixture only" };
  for (const [patch, message] of [
    [{ component: "unknown-component" }, /Unknown evidence component/],
    [{ component: "select" }, /Unknown evidence component/],
    [{ states: ["default", "selected", "expanded", "collapsed"] }, /Unknown state for j3button/],
    [{ variants: ["unknown-variant"] }, /Unknown variant for j3button/],
    [{ category: "unknown-category" }, /Invalid option/],
  ]) {
    const reporter = new Reporter();
    reporter.subset = true;
    reporter.collectionErrors = [];
    reporter.records = [{ scope: { ...scope, ...patch } }];
    assert.deepEqual(await reporter.onEnd({ status: "passed" }), { status: "failed" });
    assert.match(errors.at(-1), message);
  }
  for (const valid of [scope, { ...scope, component: "page", states: [], variants: [] }]) {
    const reporter = new Reporter();
    reporter.subset = true;
    reporter.collectionErrors = [];
    reporter.records = [{ scope: valid }];
    assert.equal(await reporter.onEnd({ status: "passed" }), undefined);
  }
  assert.deepEqual(snapshot(), before);
});

test("the browser verification helper refuses a category outside the evidence schema", async () => {
  const { verification } = await import("./browser/verification.mjs");
  const scope = { component: "j3scrollarea", states: ["rest"], variants: ["default"], note: "Unit check of the guard." };
  assert.throws(() => verification({ ...scope, category: "keyboard-pointer" }), /verification category keyboard-pointer is not one of/);
  assert.throws(() => verification({ ...scope, category: undefined }), /verification scope needs category/);
  const { annotation } = verification({ ...scope, category: "reflow" });
  assert.equal(annotation.type, "verification");
  assert.equal(JSON.parse(annotation.description).category, "reflow");
});
