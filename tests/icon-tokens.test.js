import assert from "node:assert/strict";
import test from "node:test";
import { loadResolvedProfile, statusOf, toCss } from "../scripts/lib/tokens.mjs";
import { loadManifest } from "../scripts/lib/validators.mjs";
import { readText } from "../scripts/lib/fs.mjs";

const defaultProfile = async () => {
  const manifest = await loadManifest();
  return loadResolvedProfile(manifest.profiles.find(profile => profile.id === "default").tokens);
};
const approval = token => token.extensions?.["io.github.j3w1.theme"]?.approval?.decision;

// D-051: J3Icon (C0) strokes in viewBox units; J3ActionIcon (C1) strokes in
// non-scaling CSS pixels. One token cannot carry both, so both must exist,
// differ, and be approved by the accepted decision.
test("icon.stroke and icon.stroke-action are distinct approved D-051 tokens", async () => {
  const resolved = await defaultProfile();
  const stroke = resolved.get("icon.stroke");
  const action = resolved.get("icon.stroke-action");
  assert.ok(stroke, "icon.stroke is defined");
  assert.ok(action, "icon.stroke-action is defined");
  for (const token of [stroke, action]) {
    assert.equal(statusOf(token), "approved", token.path);
    assert.equal(approval(token), "D-051", token.path);
    assert.equal(token.aliasOf, null, `${token.path} is a literal, not an alias of the other stroke`);
  }
  assert.equal(stroke.type, "number");
  assert.equal(stroke.resolved, 1.8);
  assert.match(stroke.description, /viewBox units/);
  assert.equal(action.type, "dimension");
  assert.deepEqual(action.resolved, { value: 1.5, unit: "px" });
  assert.notEqual(toCss(stroke.type, stroke.resolved), toCss(action.type, action.resolved));

  const css = await readText("exports/tokens.css");
  assert.match(css, /--icon-stroke: 1\.8;/);
  assert.match(css, /--icon-stroke-action: 1\.5px;/);
});

test("color.v5.icon is the light heading role and icon.default keeps the D-041 rose", async () => {
  const resolved = await defaultProfile();
  const icon = resolved.get("color.v5.icon");
  assert.ok(icon, "color.v5.icon is defined");
  assert.equal(icon.value, "{color.primitive.ramp.rose-600}", "an alias, not a literal colour");
  assert.equal(icon.value, resolved.get("color.v5.heading").value, "the same ramp step as the heading role");
  assert.equal(icon.resolved.hex, resolved.get("color.v5.heading").resolved.hex);
  assert.equal(icon.resolved.hex, "#f4eeee");
  assert.equal(statusOf(icon), "approved");
  assert.equal(approval(icon), "D-051");

  // Ports consume the shared role; D-051 does not change it (D-041).
  const shared = resolved.get("color.icon.default");
  assert.equal(shared.value, "{color.text.default}");
  assert.equal(approval(shared), "D-041");

  const decisions = await readText("spec/decisions.md");
  assert.match(decisions, /\| D-051 \| [^|]+ \| accepted \|/);
  assert.match(decisions, /^## D-051 /m);
});
