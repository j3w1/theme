import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { readJson, readText } from "../scripts/lib/fs.mjs";
import { loadResolvedProfile } from "../scripts/lib/tokens.mjs";
import { buildUsageIndex } from "../scripts/lib/usage.mjs";
import { validatePorts } from "../scripts/lib/validators.mjs";
import { queryUsage, queryIndexOf } from "../scripts/lib/usage-query.mjs";
import { usageSchema, portMappingSchema } from "../schemas/usage.mjs";
const manifest = await readJson("theme.json");
const profiles = new Map(await Promise.all(manifest.profiles.map(async (p) => [p.id, await loadResolvedProfile(p.tokens)])));
const globalPairs = (await readJson("spec/contrast.json")).pairs;
const index = await readJson("exports/token-usage.json");

test("the browser query projection returns the same documented results", () => {
  const projected = queryIndexOf(index);
  const cases = [ {}, { query: "input boundary" }, { query: "#e53935" }, { eligible: true },
    { surface: "color.surface.input", eligible: true },
    ...[...new Set(globalPairs.map((pair) => pair.bg))].map((surface) => ({ surface })),
    ...Object.keys(index.profiles).flatMap((profile) => [ { profile, status: "heritage" }, { profile, eligible: true } ]),
  ];
  for (const options of cases) assert.deepEqual(queryUsage(projected, options).map((t) => t.path), queryUsage(index, options).map((t) => t.path));
});

test("semantic queries require one documented edge and preserve eligibility", () => {
  const results = queryUsage(index, { surface: "color.surface.input", query: "--color-border-control" });
  assert.deepEqual(results.map((t) => t.path), ["color.border.control"]);
  assert.equal(results[0].eligibility.action, "use");
  assert.equal(queryUsage(index, { surface: "color.surface.input", query: "--color-border-divider" }).length, 0);
  assert.equal(queryUsage(index, { profile: "extended", eligible: true }).length, 0);
  assert.ok(queryUsage(index, { query: "#e53935" }).length > 1);
  assert.equal(queryUsage(index, { query: "--color-border-control" })[0].path, "color.border.control");
  assert.ok(!queryUsage(index, { query: "input boundary" }).some((t) => t.path === "color.border.divider"));
});

test("usage facets must match on the same edge, not across two edges of one token", () => {
  const edge = (part, state) => ({ component: "field", part, state, variant: null, surface: "color.surface.input" });
  const token = { path: "color.border.control", group: "border", variable: "--color-border-control", css: "#000000", description: "", status: "approved", eligibility: { action: "use" }, uses: [edge("border", "default"), edge("fill", "disabled")] };
  const fixture = { profiles: { default: { tokens: { [token.path]: token } } } };
  assert.equal(queryUsage(fixture, { component: "field", part: "border", state: "default" }).length, 1);
  assert.equal(queryUsage(fixture, { component: "field", part: "fill", state: "disabled" }).length, 1);
  assert.equal(queryUsage(fixture, { component: "field", part: "border", state: "disabled" }).length, 0);
});

test("a controlled mapping change updates reverse usage without merging equal values", () => {
  const at = globalPairs.findIndex((pair) => pair.fg === "color.border.control" && pair.bg === "color.surface.input");
  assert.ok(at >= 0);
  const changed = structuredClone(globalPairs);
  changed[at].fg = "color.border.selected-indicator";
  const usesOf = (pairs, path) => buildUsageIndex({ manifest, profiles, globalPairs: pairs }).profiles.default.tokens[path].uses.filter((use) => use.surface === "color.surface.input").length;
  assert.equal(usesOf(globalPairs, "color.border.control") - usesOf(changed, "color.border.control"), 1);
  assert.equal(usesOf(globalPairs, "color.border.selected-indicator"), 0);
  assert.equal(usesOf(changed, "color.border.selected-indicator"), 1);
  const { tokens } = buildUsageIndex({ manifest, profiles, globalPairs: changed }).profiles.default;
  assert.equal(tokens["color.border.active"].css, tokens["color.border.selected-indicator"].css);
  assert.notDeepEqual(tokens["color.border.active"].uses, tokens["color.border.selected-indicator"].uses);
});

test("every indexed source resolves to an actual source line and the schema is closed", async () => {
  usageSchema(z).parse(index);
  const cache = new Map();
  for (const p of Object.values(index.profiles)) for (const token of Object.values(p.tokens)) {
    for (const source of [token.source, ...token.uses.map((u) => u.source), ...token.contrast.map((c) => c.source)]) {
      if (!cache.has(source.file)) cache.set(source.file, (await readText(source.file)).split("\n"));
      assert.ok(source.line > 0 && source.line <= cache.get(source.file).length, JSON.stringify(source));
    }
  }
  const source = index.profiles.default.tokens["color.border.control"].uses.find((u) => u.port === "obsidian" && u.nativeKey === "--checkbox-border-color").source;
  assert.match(cache.get(source.file)[source.line - 1], /--checkbox-border-color/);
  assert.throws(() => usageSchema(z).parse({ ...index, guessedConsumers: [] }));
});

test("ports are explicit, complete and never fabricated", async () => {
  const declared = (await Promise.all((await validatePorts()).filter((p) => p.profile === "default").map((p) => readJson(`ports/${p.id}/mapping.json`))))
    .reduce((n, mapping) => n + Object.values(mapping.mappings).flat().length, 0);
  assert.ok(declared > 0);
  assert.equal(Object.values(index.profiles.default.tokens).flatMap((t) => t.uses).filter((u) => u.kind === "port").length, declared);
  const mapping = { schemaVersion: 1, mappings: { "color.border.control": ["InputBorder"] },
    unmapped: Object.fromEntries([...profiles.get("default").keys()].filter((p) => p !== "color.border.control").map((p) => [p, "Outside fixture scope"])) };
  portMappingSchema(z).parse(mapping);
  const port = { id: "fixture", profile: "default", mapping };
  const next = buildUsageIndex({ manifest, profiles, ports: [port] });
  assert.equal(next.profiles.default.tokens["color.border.control"].uses[0].nativeKey, "InputBorder");
  assert.equal(next.profiles.default.tokens["color.border.divider"].unmappedPorts[0].reason, "Outside fixture scope");
  assert.throws(() => buildUsageIndex({ manifest, profiles, ports: [{ ...port, profile: "unknown" }] }), /unknown profile/);
  assert.throws(() => buildUsageIndex({ manifest, profiles, ports: [{ ...port, mapping: { ...mapping, unmapped: {} } }] }), /exactly once/);
});
