import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { listFiles, readJson, readText, repoRoot, sha256 } from "../scripts/lib/fs.mjs";
import { portTokenDigestGenerator } from "../scripts/lib/generators.mjs";
import { buildPlan, parseOptions, PORTS } from "../scripts/lib/port-setup.mjs";

test("all ports carry the exact generated tokenDigest of exports/tokens.resolved.json", async () => {
  const resolvedBytes = await readText("exports/tokens.resolved.json");
  const expectedDigest = sha256(resolvedBytes);
  const digests = await readJson("exports/digests.json");
  assert.equal(digests.files["exports/tokens.resolved.json"], expectedDigest);

  const portDirs = [...new Set((await listFiles("ports")).map((f) => f.split("/")[1]).filter((d) => d && !d.endsWith(".md")))].sort();
  assert.deepEqual(portDirs, [...PORTS].sort());

  for (const id of portDirs) {
    const port = await readJson(`ports/${id}/port.json`);
    assert.equal(port.tokenDigest, expectedDigest, `ports/${id}/port.json tokenDigest matches exports/tokens.resolved.json`);
  }
});

test("portTokenDigestGenerator passes clean check and flags stale digests without writing", async () => {
  const expectedDigest = sha256(await readText("exports/tokens.resolved.json"));
  const clean = await portTokenDigestGenerator.run({ check: true, tokenDigest: expectedDigest });
  assert.equal(clean.files.length, PORTS.length);
  assert.deepEqual(clean.changed, []);

  const stale = await portTokenDigestGenerator.run({ check: true, tokenDigest: "sha256-staleDigestForTestOnly000000000000000000=" });
  assert.equal(stale.changed.length, PORTS.length);
  for (const id of PORTS) {
    assert.ok(stale.changed.includes(`ports/${id}/port.json`), `stale check flags ports/${id}/port.json`);
  }
});

test("port-setup still refuses a stale tokenDigest", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "j3w1-stale-digest-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (rel, text) => {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  };
  const bytes = '{"fixture":"v5"}\n';
  const digest = sha256(bytes);
  write("exports/tokens.resolved.json", bytes);
  write("exports/digests.json", JSON.stringify({ files: { "exports/tokens.resolved.json": digest } }));
  write("package.json", '{"type":"module"}');
  for (const id of PORTS) {
    const port = JSON.parse(fs.readFileSync(path.join(repoRoot, `ports/${id}/port.json`), "utf8"));
    port.tokenDigest = id === "warp" ? "sha256-staleDigestForTestOnly000000000000000000=" : digest;
    write(`ports/${id}/port.json`, JSON.stringify(port));
    for (const file of port.files) write(`ports/${id}/${file.path}`, "pinned\n");
  }
  const git = (args) => execFileSync("git", ["-C", root, ...args], { stdio: "pipe" }).toString().trim();
  git(["init", "--quiet"]);
  git(["add", "."]);
  git(["-c", "user.name=Test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", "init"]);

  assert.throws(
    () => buildPlan(parseOptions(["--ports", "warp", "--dry-run"]), { root, platform: "linux", home: root, env: process.env }),
    /token digest is stale/,
  );
  const okPlan = buildPlan(parseOptions(["--ports", "ghostty", "--dry-run"]), { root, platform: "linux", home: root, env: process.env });
  assert.equal(okPlan.targets[0].id, "ghostty");
});

test("Theme 5.0 v1.28 tokens resolve consistently and emit additive CSS custom properties in @layer j3.tokens", async () => {
  const resolved = (await readJson("exports/tokens.resolved.json")).profiles.default.tokens;
  const css = await readText("exports/tokens.css");
  assert.match(css, /^@layer j3\.tokens \{/m);

  const rampTokens = Object.entries(resolved).filter(([p]) => p.startsWith("color.primitive.ramp."));
  const brandTokens = Object.entries(resolved).filter(([p]) => p.startsWith("color.primitive.brand."));
  const v5ColorTokens = Object.entries(resolved).filter(([p]) => p.startsWith("color.v5."));
  assert.equal(rampTokens.length, 72); // 68 D-048 steps + 4 neutral-150..350 (D-100)
  assert.equal(brandTokens.length, 14);
  assert.equal(v5ColorTokens.length, 147); // 111 D-048 roles + color.v5.icon (D-051) + color.v5.key-legend-pressed (D-053; D-090 removed its second role) + color.v5.backdrop (D-055) + color.v5.skeleton (D-057) + color.v5.title-line (D-058) + color.v5.time-rule (D-059) + color.v5.strip (D-060) + color.v5.on-hover and color.v5.on-press (D-062) + color.v5.print-surface (D-064) + color.v5.aliwangwang (D-065) + color.v5.diff-remove-text (D-066) + color.v5.diff-word-add (D-067) + color.v5.diff-word-remove (D-068) + color.v5.terminal-text (D-069) + color.v5.typing-pill (D-070) + color.v5.latest-count (D-071) + color.v5.media-scrim (D-072) + color.v5.data-rule (D-073) + color.v5.toggle-rest (D-074) + color.v5.tool-frame (D-075) + color.v5.device-bezel (D-077) + color.v5.remote-scrim (D-078) + color.v5.explorer-selected (D-079) + color.v5.explorer-selected-border (D-080) + color.v5.optical-white (D-081) + color.v5.danger-fill, danger-fill-border and danger-fill-hover (D-083) + color.v5.document-page (D-084) + color.v5.busy-ring (D-085) + color.v5.diff-word-add-shared and color.v5.diff-word-remove-shared (D-091) + color.v5.message-own-app (D-093) + color.v5.quote-bar-app and color.v5.peer-name-app (D-094)

  for (const [tokenPath, token] of rampTokens) {
    const shortName = `--${tokenPath.slice("color.primitive.ramp.".length)}`;
    assert.ok(css.includes(`${shortName}: ${token.css};`), `tokens.css exports ${shortName}`);
  }
  for (const [tokenPath, token] of v5ColorTokens) {
    const shortName = `--${tokenPath.slice("color.v5.".length)}`;
    if (token.aliasOf?.startsWith("color.primitive.ramp.")) {
      const step = token.aliasOf.slice("color.primitive.ramp.".length);
      assert.ok(css.includes(`${shortName}: var(--${step});`), `tokens.css aliases ${shortName} -> --${step}`);
    } else {
      assert.ok(css.includes(`${shortName}: ${token.css};`), `tokens.css exports brand ${shortName}`);
    }
  }
  for (const shortVar of [
    "--control-height: 24px;",
    "--font-ui: 0.7187496875rem;", // D-061: v1.38 0.884615rem * 0.8125
    "--motion-fast: 100ms;",
    "--motion-regular: 140ms;",
    "--motion-slow: 240ms;",
    "--disabled-opacity: 0.38;",
    "--mono: var(--font-mono), var(--font-cjk), monospace;",
    "--hair: 1px;",
    "--link-underline-width: var(--hair);",
  ]) {
    assert.ok(css.includes(shortVar), `tokens.css includes ${shortVar}`);
  }
  const hairBlocks = [
    "  @media (min-resolution: 1.25dppx) {\n    :root {\n      --hair: calc(1px / 1.25);\n    }\n  }",
    "  @media (min-resolution: 1.5dppx) {\n    :root {\n      --hair: calc(1px / 1.5);\n    }\n  }",
    "  @media (min-resolution: 1.75dppx) {\n    :root {\n      --hair: calc(1px / 1.75);\n    }\n  }",
    "  @media (min-resolution: 2dppx) {\n    :root {\n      --hair: calc(1px / 2);\n    }\n  }",
    "  @media (min-resolution: 3dppx) {\n    :root {\n      --hair: calc(1px / 3);\n    }\n  }",
  ];
  assert.ok(css.includes(hairBlocks.join("\n\n")), "tokens.css emits all five --hair resolution steps in ascending order");
});
