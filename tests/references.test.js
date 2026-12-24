import assert from "node:assert/strict";
import test from "node:test";
import { readJson } from "../scripts/lib/fs.mjs";
import { validateReferences } from "../scripts/lib/validators.mjs";

test("sources and catalogue validate and pin the two source revisions", async () => {
  const { sources, catalogue } = await validateReferences();
  assert.equal(sources.repositories["j3w1-web"].revision, "ffa81225149e6b6e26d0b4a850223a1781c3b973");
  assert.equal(sources.repositories["legacy-i3"].revision, "98413159d17e7e77e301b21fb688262e8b16d676");
  for (const entry of catalogue.entries) assert.equal(entry.verificationStatus, "reference-only");
});

// The mapping names 4.x roles, which D-095 removed; it stays as the record of
// where each site value went. The 5.0 values have their own tests.
test("every legacy site variable stays recorded in the mapping", async () => {
  const snapshot = await readJson("references/j3w1-web/custom-properties.json");
  const mapping = await readJson("references/j3w1-web/mapping.json");
  for (const variable of Object.keys({ ...snapshot.roles, ...snapshot.ansi })) {
    if (variable === "--xbg" || variable === "--xfg") continue;
    assert.ok(mapping.map[variable]?.token, `${variable} is not mapped`);
  }
  for (const variable of Object.keys(snapshot.geometry)) assert.ok(mapping.siteSpecific[variable], `${variable} needs a site-specific note`);
});
