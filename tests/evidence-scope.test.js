import assert from "node:assert/strict";
import test from "node:test";

test("the browser verification helper refuses a category outside the evidence schema", async () => {
  const { verification } = await import("./browser/verification.mjs");
  const scope = { component: "j3scrollarea", states: ["rest"], variants: ["default"], note: "Unit check of the guard." };
  assert.throws(() => verification({ ...scope, category: "keyboard-pointer" }), /verification category keyboard-pointer is not one of/);
  assert.throws(() => verification({ ...scope, category: undefined }), /verification scope needs category/);
  const { annotation } = verification({ ...scope, category: "reflow" });
  assert.equal(annotation.type, "verification");
  assert.equal(JSON.parse(annotation.description).category, "reflow");
});
