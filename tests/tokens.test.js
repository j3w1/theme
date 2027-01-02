import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { tokenFileSchema } from "../schemas/tokens.mjs";
import { REQUIRED_ROLES } from "../schemas/roles.mjs";
import { cssVar, flattenTree, hexToColor, loadResolvedProfile, resolveTokens, toCss, TokenError } from "../scripts/lib/tokens.mjs";
import { loadManifest, validateTokens } from "../scripts/lib/validators.mjs";
import { loadTokenExports } from "./helpers/tokens.mjs";

const color = (hex) => ({ $type: "color", $value: hexToColor(hex) });

test("default is the only profile and defines exactly the 5.0 roles, the kept names and their primitives", async () => {
  const manifest = await loadManifest();
  assert.deepEqual(manifest.profiles.map((profile) => profile.id), ["default"]);
  const resolved = await loadResolvedProfile(manifest.profiles[0].tokens);
  for (const role of REQUIRED_ROLES) assert.ok(resolved.has(role), `default lacks ${role}`);
  const primitives = [...resolved.keys()].filter((path) => path.startsWith("color.primitive."));
  for (const path of primitives) assert.match(path, /^color\.primitive\.(ramp|brand)\./);
  assert.deepEqual([...resolved.keys()].filter((path) => !path.startsWith("color.primitive.")).sort(), [...REQUIRED_ROLES].sort());
});

test("the token validator accepts the committed sources", async () => {
  const { profiles, defaultId } = await validateTokens();
  assert.equal(defaultId, "default");
  assert.ok(profiles.get("default").size >= 300);
});

test("rose typography and the semantic hues carry the expected values", async () => {
  const { profiles } = await validateTokens();
  const d = profiles.get("default");
  for (const role of ["hover", "selected", "line", "control"].map((name) => `color.v5.${name}`)) {
    const [r, g, b] = d.get(role).resolved.components;
    assert.ok(r > b && b >= g, `${role} must remain warm, without a blue cast`);
  }
  for (const [role, hex] of Object.entries({
    canvas: "#000000", raised: "#000000", "code-surface": "#000000", "inline-tint": "#000000", "document-page": "#000000", text: "#e99499", subtle: "#a66a6e", hint: "#a66a6e", "status-warn": "#e5c07b", "status-ok": "#6fd698",
    "status-info": "#8ac4ff", focus: "#e53935", selection: "#5a1512",
  })) assert.equal(d.get(`color.v5.${role}`).resolved.hex, hex, role);
  assert.equal(d.get("radius.none").resolved.value, 0);
  assert.equal(toCss("dimension", d.get("v5.size.hair").resolved), "1px", "the focus ring's width");
});

test("css variable names are unique per profile and derived from paths", async () => {
  const { profiles } = await validateTokens();
  for (const resolved of profiles.values()) {
    const seen = new Set();
    for (const path of resolved.keys()) {
      const v = cssVar(path);
      assert.ok(!seen.has(v), v);
      seen.add(v);
    }
  }
  assert.equal(cssVar("color.v5.status-ok"), "--color-v5-status-ok");
});

test("the resolver detects cycles, dangling references and type mismatches", () => {
  const cycle = flattenTree({ a: { $type: "color", $value: "{b}" }, b: { $type: "color", $value: "{a}" } }, "fixture");
  assert.throws(() => resolveTokens(cycle), (e) => e instanceof TokenError && /cycle/.test(e.message));
  const dangling = flattenTree({ a: { $type: "color", $value: "{missing}" } }, "fixture");
  assert.throws(() => resolveTokens(dangling), /unknown token/);
  const mismatch = flattenTree({ a: color("#ffffff"), b: { $type: "dimension", $value: "{a}" } }, "fixture");
  assert.throws(() => resolveTokens(mismatch), /of type color/);
  const untyped = flattenTree({ a: { $value: { value: 1, unit: "px" } } }, "fixture");
  assert.throws(() => resolveTokens(untyped), /no \$type/);
});

test("group $type inheritance and composite part aliases resolve", () => {
  const flat = flattenTree(
    {
      color: { $type: "color", red: { $value: hexToColor("#e53935") } },
      width: { $type: "dimension", one: { $value: { value: 1, unit: "px" } } },
      ring: { $type: "border", $value: { color: "{color.red}", width: "{width.one}", style: "dashed" } },
    },
    "fixture",
  );
  const resolved = resolveTokens(flat);
  assert.equal(resolved.get("color.red").type, "color");
  assert.equal(toCss("border", resolved.get("ring").resolved), "1px dashed #e53935");
});

test("the structural schema rejects a hex that disagrees with its components and reserved-key typos", () => {
  const schema = tokenFileSchema(z);
  const bad = { a: { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 1, hex: "#ffffff" } } };
  assert.equal(schema.safeParse(bad).success, false);
  assert.equal(schema.safeParse({ a: { $type: "color", $values: 1 } }).success, false);
  assert.equal(schema.safeParse({ "Bad Name": { $type: "number", $value: 1 } }).success, false);
  assert.equal(schema.safeParse({ ok: { $type: "number", $value: 1, $description: "d" } }).success, true);
});

test("hexToColor round-trips every exported opaque colour", async () => {
  const { profiles } = await validateTokens();
  const expectedOpaque = [...profiles.get("default").values()].filter((token) => token.type === "color" && (token.resolved.alpha ?? 1) === 1).length;
  const tokens = Object.values((await loadTokenExports()).profiles.default.tokens).filter((token) => token.type === "color" && (token.value.alpha ?? 1) === 1);
  assert.ok(tokens.length > 0, "exported opaque colours must be non-empty");
  assert.equal(tokens.length, expectedOpaque);
  for (const { value: { hex } } of tokens) {
    const value = hexToColor(hex);
    assert.equal(value.hex, hex);
    assert.deepEqual(value.components.map((c) => Math.round(c * 255)), [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  }
});
