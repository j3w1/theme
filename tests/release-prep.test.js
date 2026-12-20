import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("changesets config is configured for public @j3w1/ui releases on main", () => {
  const cfg = JSON.parse(readFileSync(".changeset/config.json", "utf8"));
  assert.equal(cfg.access, "public");
  assert.equal(cfg.baseBranch, "main");
  assert.equal(cfg.commit, false);
  assert.ok(Array.isArray(cfg.ignore) && cfg.ignore.includes("j3w1-theme"));
});

test("packages/ui ships LICENSE.md and THIRD-PARTY-NOTICES.md covering all required attributions", () => {
  const pkg = JSON.parse(readFileSync("packages/ui/package.json", "utf8"));
  assert.ok(pkg.files.includes("LICENSE.md"), "LICENSE.md must be in packages/ui files allowlist");
  assert.ok(pkg.files.includes("THIRD-PARTY-NOTICES.md"), "THIRD-PARTY-NOTICES.md must be in packages/ui files allowlist");

  const notices = readFileSync("packages/ui/THIRD-PARTY-NOTICES.md", "utf8");
  for (const required of [
    "Inter",
    "SIL Open Font License 1.1",
    "Hack Nerd Font",
    "JsBarcode",
    "Shiki",
    "pdfjs-dist",
    "Apache License 2.0",
    "Android",
    "Creative Commons Attribution 3.0",
  ]) {
    assert.ok(notices.includes(required), `THIRD-PARTY-NOTICES.md missing required attribution: ${required}`);
  }
});

test("release docs document SemVer boundaries and A37 npm trusted publishing without secrets", () => {
  const doc = readFileSync("docs/release.md", "utf8");
  for (const phrase of ["Vue component API", "Design tokens", "CLI", "trusted publishing", "id-token: write", "NPM_BOOTSTRAP_TOKEN"]) {
    assert.ok(doc.includes(phrase), `docs/release.md missing: ${phrase}`);
  }
  const consume = readFileSync("agents/consume.md", "utf8");
  assert.doesNotMatch(consume, /Until npm publication/i);
  assert.match(consume, /@j3w1\/ui@<version>/);
  const readme = readFileSync("README.md", "utf8");
  assert.doesNotMatch(readme, /npm publication is still an owner action/i);
});
