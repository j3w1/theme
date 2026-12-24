import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import postcss from "postcss";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

/* D-087: compact is the only density. The density variables carry the compact
   values where no data-density is set, and no other mode exists. */

const declarations = (css, ...selectors) => {
  let rule = null;
  postcss.parse(css).walkRules((node) => {
    if (!rule && selectors.every((s) => node.selectors.includes(s))) rule = node;
  });
  assert.ok(rule, `no rule for ${selectors.join(", ")}`);
  return Object.fromEntries(rule.nodes.filter((node) => node.type === "decl").map((decl) => [decl.prop, decl.value]));
};

export const COMPACT = { "--density-control-height": "24px", "--density-row-height": "28px", "--density-control-padding-x": "8px", "--density-icon": "12px", "--density-gap": "2px" };

export function assertDensityTokensCss(css, label = "tokens.css") {
  const compact = declarations(css, ":root", '[data-density="compact"]');
  for (const [prop, value] of Object.entries(COMPACT)) assert.equal(compact[prop], value, `${label} compact ${prop}`);
  assert.doesNotMatch(css, /comfortable/i, `${label} has no comfortable density`);
}

test("site/src/styles/tokens.generated.css defines compact on :root as the only density", async () => {
  assertDensityTokensCss(await readText("site/src/styles/tokens.generated.css"), "site/src/styles/tokens.generated.css");
});

const packageTokensFile = "packages/ui/dist/tokens.css";
const hasPackageTokens = existsSync(path.join(repoRoot, packageTokensFile));
test(
  `${packageTokensFile} defines compact on :root as the only density`,
  { skip: !hasPackageTokens && !process.env.REQUIRE_UI_DIST ? "build @j3w1/ui first (checked unconditionally in ui:pack / ui:proof)" : false },
  async () => {
    assertDensityTokensCss(await readText(packageTokensFile), packageTokensFile);
  },
);

test("no profile resolves a comfortable density token", async () => {
  const { profiles } = JSON.parse(await readText("exports/tokens.resolved.json"));
  for (const [id, profile] of Object.entries(profiles)) {
    const density = Object.keys(profile.tokens).filter((name) => name.startsWith("density."));
    assert.deepEqual(density.filter((name) => !name.startsWith("density.compact.")), [], id);
    assert.equal(density.length, 5, id);
  }
});

test("recipe wrappers without data-density are compact", async () => {
  const css = await readText("exports/recipes/button/tokens.css");
  const rule = postcss.parse(css).nodes.find((node) => node.type === "rule" && node.selectors.includes(".j3w1-recipe") && node.selectors.includes('.j3w1-recipe[data-density="compact"]'));
  assert.ok(rule, "the compact density rule also applies to the bare .j3w1-recipe wrapper");
});
