import assert from "node:assert/strict";
import test from "node:test";
import { loadResolvedProfile, statusOf } from "../scripts/lib/tokens.mjs";
import { loadManifest } from "../scripts/lib/validators.mjs";
import { readText } from "../scripts/lib/fs.mjs";

const defaultProfile = async () => {
  const manifest = await loadManifest();
  return loadResolvedProfile(manifest.profiles.find(profile => profile.id === "default").tokens);
};
const approval = token => token.extensions?.["io.github.j3w1.theme"]?.approval?.decision;

test("color.v5.icon is the light heading role on the shared ramp step", async () => {
  const resolved = await defaultProfile();
  const icon = resolved.get("color.v5.icon");
  assert.ok(icon, "color.v5.icon is defined");
  assert.equal(icon.value, "{color.primitive.ramp.rose-600}", "an alias, not a literal colour");
  assert.equal(icon.value, resolved.get("color.v5.heading").value, "the same ramp step as the heading role");
  assert.equal(icon.resolved.hex, resolved.get("color.v5.heading").resolved.hex);
  assert.equal(icon.resolved.hex, "#f4eeee");
  assert.equal(statusOf(icon), "approved");
  assert.equal(approval(icon), "D-051");

  const decisions = await readText("spec/decisions.md");
  assert.match(decisions, /\| D-051 \| [^|]+ \| accepted \|/);
  assert.match(decisions, /^## D-051 /m);
});
