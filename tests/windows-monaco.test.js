import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { defaultTokens } from "./helpers/tokens.mjs";

const port = new URL("../ports/windows/", import.meta.url);
const preview = JSON.parse(readFileSync(new URL("host.json", port), "utf8")).monacoPreview;
const source = readFileSync(new URL("dist/j3w1-powertoys-preview.wh.cpp", port), "utf8");

test("PowerToys module preview requires its own fixed version, HTML and JavaScript", () => {
  const pin = preview.moduleTemplate;
  assert.equal(pin.hostVersion, "0.103.3551.0");
  assert.ok(!preview.hostVersions.includes(pin.hostVersion));
  assert.notEqual(pin.templateSha256, preview.templateSha256);
  assert.ok(source.includes("moduleHostVersion={MAKELONG(103,0),MAKELONG(0,3551)}"));
  assert.ok(source.includes('moduleTemplate ? "' + pin.templateSha256 + '" : "' + preview.templateSha256 + '"'));
  assert.ok(source.includes('ReviewedAsset(modulePath,8*1024*1024,"' + pin.moduleSha256 + '")'));
  assert.match(source, /ReviewedAsset\(templatePath,65536,TemplateDigest\(\)\) && ReviewedModule\(\)/);
  assert.match(source, /!MatchesDigest\(html,TemplateDigest\(\)\) \|\| !ReviewedModule\(\) \|\| !ApplyPalette\(html\)/);
});

function runTheme(theme, forcedColors) {
  const script = /ReplaceOnce\(html,"definePowerToysTheme\(theme\);",\s*R"J3W1\(([\s\S]*?)\)J3W1"/.exec(source);
  assert.ok(script, "the module preview replaces the host theme call");
  const result = {};
  runInNewContext(script[1], {
    theme,
    window: {
      matchMedia(query) {
        assert.equal(query, "(forced-colors: active)");
        return { matches: forcedColors };
      },
    },
    definePowerToysTheme(base) { result.original = base; },
    monaco: {
      editor: {
        defineTheme(name, definition) {
          assert.equal(name, "theme");
          result.definition = structuredClone(definition);
        },
      },
    },
    document: {
      createElement(tag) {
        assert.equal(tag, "style");
        return {};
      },
      head: { appendChild(style) { result.css = style.textContent; } },
    },
  });
  return result;
}

test("PowerToys dark module preview uses the mapped editor and syntax palette", async () => {
  const tokens = await defaultTokens();
  const { original, definition, css } = runTheme("vs-dark", false);
  assert.equal(original, undefined);
  assert.equal(definition.base, "vs-dark");
  assert.equal(definition.inherit, true);
  for (const [name, role] of Object.entries(preview.colors)) {
    assert.equal(definition.colors[name], tokens[role].css, name);
  }
  assert.deepEqual(definition.rules, Object.entries(preview.syntax).map(([token, role]) => ({
    token, foreground: tokens[role].css.slice(1),
  })));
  assert.ok(css.includes(definition.colors["editor.background"]));
  assert.ok(css.includes(definition.colors["editor.foreground"]));
});

test("PowerToys light and forced colors retain the original theme and stylesheet", () => {
  assert.deepEqual(runTheme("vs", false), { original: "vs" });
  assert.deepEqual(runTheme("vs-dark", true), { original: "vs-dark" });
});
