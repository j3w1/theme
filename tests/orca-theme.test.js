import assert from "node:assert/strict";
import test from "node:test";
import { colorValue } from "../scripts/lib/color.mjs";
import { composite, contrastHex, ratio as contrastRatio } from "../scripts/lib/contrast.mjs";
import { readJson, readText } from "../scripts/lib/fs.mjs";

const mapping = await readJson("ports/orca/mapping.json");
const source = await readJson("ports/orca/src/theme.json");
const tokens = (await readJson("exports/tokens.resolved.json")).profiles.default.tokens;
const app = await readJson("ports/orca/dist/app-theme.json");
const terminal = await readJson("ports/orca/dist/terminal-theme.json");

test("Orca editor and chat selection use the terminal palette with readable selected text", () => {
  const editor = app.tokens["--editor-selection"];
  assert.match(editor, /^#[a-f0-9]{8}$/);
  assert.equal(editor.slice(0, 7), terminal.terminal.selectionBackground);
  const alpha = Number.parseInt(editor.slice(7), 16) / 255;
  assert.ok(alpha > 0 && alpha < 1, "editor find matches must show through the selection");
  const editorSelection = composite(colorValue(editor, alpha), colorValue(app.tokens["--editor-surface"]));
  assert.ok(contrastRatio(colorValue(app.tokens["--foreground"]), editorSelection) >= 4.5);

  const chat = app.tokens["--chat-selection"];
  const chatText = app.tokens["--chat-selection-foreground"];
  assert.equal(chat, terminal.terminal.selectionBackground);
  assert.equal(chatText, terminal.terminal.selectionForeground);
  assert.ok(contrastHex(chatText, chat) >= 4.5);
});

test("Orca app, syntax, terminal and legacy palette carry every mapped role exactly once", async () => {
  const actual = new Map();
  for (const [key, value] of Object.entries(app.tokens)) actual.set(`app.tokens.${key}`, value);
  for (const rule of app.tokenColors) actual.set(`app.tokenColors.${rule.name}.foreground`, rule.settings.foreground);
  for (const [key, value] of Object.entries(terminal.terminal)) actual.set(`terminal.${key}`, value);
  for (const line of (await readText("ports/orca/dist/agnoster.zsh")).split("\n")) {
    if (!line.startsWith("AGNOSTER_")) continue;
    const match = /^(AGNOSTER_[A-Z_]+)='(#[a-f0-9]{6})'$/.exec(line);
    assert.ok(match, `prompt line is a literal colour assignment: ${line}`);
    actual.set(`prompt.${match[1]}`, match[2]);
  }
  for (const match of (await readText("ports/orca/dist/agnoster.zsh")).matchAll(/\b([a-z]{2})=38;2;(\d+);(\d+);(\d+)/g)) {
    actual.set(`shell.LS_COLORS.${match[1]}`, `#${match.slice(2).map(value => Number(value).toString(16).padStart(2, "0")).join("")}`);
  }
  for (const line of (await readText("ports/orca/dist/config.ghostty")).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [, key, value] = /^([^=]+?)\s*=\s*(.+)$/.exec(line);
    const palette = key.trim() === "palette" ? /^(\d+)=(.+)$/.exec(value) : null;
    actual.set(palette ? `palette[${palette[1]}]` : key.trim(), palette ? palette[2] : value);
  }
  const expected = new Map();
  for (const [role, keys] of Object.entries(mapping.mappings)) for (const key of keys) {
    assert.ok(!expected.has(key), `${key} is mapped once`);
    const css = key === "app.tokens.--editor-selection" ? `${tokens[role].css}cc` : tokens[role].css;
    expected.set(key, key === "font-family" ? css.split(",")[0].trim().replace(/^"|"$/g, "") : key === "font-size" ? String(/rem$/.test(css) ? Number.parseFloat(css) * 16 : Number.parseFloat(css)) : css);
  }
  assert.deepEqual([...actual].sort(), [...expected].sort());
});

test("Agnoster branch branding uses prompt roles without replacing semantic ANSI green", async () => {
  const prompt = await readText("ports/orca/dist/agnoster.zsh");
  for (const state of ["CLEAN", "DIRTY"]) {
    assert.ok(prompt.includes(`AGNOSTER_GIT_${state}_BG='${tokens["color.v5.raised"].css}'`));
    assert.ok(prompt.includes(`AGNOSTER_GIT_${state}_FG='${tokens["color.terminal.prompt-text"].css}'`));
  }
  assert.ok(prompt.includes(`AGNOSTER_DIR_BG='${tokens["color.v5.select"].css}'`));
  assert.notEqual(tokens["color.v5.select"].css, tokens["color.v5.raised"].css, "path and branch remain visually distinct");
  assert.notEqual(tokens["color.terminal.ansi.2"].css, tokens["color.terminal.prompt-text"].css);
  assert.doesNotMatch(prompt, /\\033|\\x1b|\\e\]|\u001b/, "prompt assignments emit no terminal palette changes");
});

test("GNU ls directory branding uses rose independently of semantic ANSI blue", async () => {
  assert.deepEqual(source.lsColorTypes, ["no", "fi", "di", "ln", "or", "mi"]);
  assert.ok(mapping.mappings["color.v5.bright"].includes("shell.LS_COLORS.di"));
  assert.notEqual(tokens["color.v5.bright"].css, tokens["color.terminal.ansi.4"].css);
  const shell = await readText("ports/orca/dist/agnoster.zsh");
  assert.ok(shell.includes('retained+=("$entry")'), "unowned executable and extension rules are preserved");
  assert.ok(shell.includes('no=*|fi=*|di=*|ln=*|or=*|mi=*'), "only declared type keys are replaced on repeated source");
});

test("Orca plugin uses only content contributions and preserves scope selectors and styles", async () => {
  const plugin = await readJson("ports/orca/dist/orca-plugin.json");
  assert.equal(plugin.execution, "data");
  assert.equal(plugin.engines.orca, ">=1.4.253");
  assert.equal(plugin.main, undefined);
  assert.equal(plugin.capabilities, undefined);
  assert.equal(plugin.id, "theme");
  assert.equal(plugin.name, "j3w1 Theme");
  assert.equal(
    plugin.description,
    "Black-and-red dark theme for Orca: app, editor, terminal and file icons, plus Hack Nerd Font. Turn each part on with Use now; pick the font in Settings > Appearance.",
  );
  assert.deepEqual(plugin.screenshots.map(item => item.path), ["images/diff.png", "images/settings.png"]);
  assert.deepEqual(Object.keys(plugin.contributes).sort(), ["fonts", "iconThemes", "terminalThemes", "themes"]);
  assert.deepEqual(plugin.contributes.themes, [{ id: "j3w1-dark", title: "j3w1 App", path: "app-theme.json" }]);
  assert.deepEqual(plugin.contributes.terminalThemes, [{ id: "j3w1-terminal", title: "j3w1 Terminal", path: "terminal-theme.json" }]);
  assert.deepEqual(plugin.contributes.iconThemes, [{ id: "j3w1-icons", title: "j3w1 Icons", path: "icon-theme.json" }]);
  assert.equal(app.base, "dark");
  assert.equal(terminal.mode, "dark");
  assert.deepEqual(Object.keys(app.tokens), source.appTokens);
  assert.deepEqual(Object.keys(terminal.terminal), source.terminalKeys);
  for (const expected of source.scopes) {
    const rule = app.tokenColors.find(rule => rule.name === expected.name);
    assert.deepEqual(rule.scope, expected.scope);
    assert.equal(rule.settings.fontStyle, expected.fontStyle);
  }
});


test("Orca maps every key in the port’s public app token contract", async () => {
  const contract = await readJson("tests/fixtures/orca-app-theme-tokens.json");
  assert.equal(contract.hostVersion, "1.4.326");
  assert.deepEqual(source.appTokens, contract.tokens);
  assert.deepEqual(Object.keys(app.tokens), contract.tokens);
  for (const key of ["--sidebar-primary-foreground", "--sidebar-accent-foreground", "--worktree-sidebar-accent-foreground", "--host-badge-foreground", "--tab-inactive-foreground"]) {
    assert.ok([tokens["color.v5.text"].css, tokens["color.v5.bright"].css].includes(app.tokens[key]), key + " uses ordinary rose text");
  }
  assert.equal(app.tokens["--tab-active"], tokens["color.v5.select"].css);
  assert.equal(app.tokens["--tab-active-foreground"], tokens["color.v5.heading"].css);
  for (const key of ["--background","--editor-surface","--card","--popover","--secondary","--muted","--sidebar","--sidebar-primary","--sidebar-accent","--worktree-sidebar","--worktree-sidebar-accent","--worktree-sidebar-active","--host-badge","--tab-bar","--tab-inactive","--chat-user-message","--input"]) assert.equal(app.tokens[key], "#000000", key + " preserves the requested solid-black application surface");
  assert.equal(app.tokens["--primary"], tokens["color.v5.control"].css);
  assert.equal(app.tokens["--primary-foreground"], tokens["color.v5.heading"].css);
  assert.equal(app.tokens["--text-link"], tokens["color.v5.link"].css);
  assert.equal(app.tokens["--theme-accent-foreground"], tokens["color.v5.canvas"].css);
  assert.equal(app.tokens["--floating-border"], tokens["color.v5.edge"].css);
  assert.equal(app.tokens["--menu-separator"], tokens["color.v5.line"].css);
  assert.equal(app.tokens["--worktree-sidebar-section-divider"], tokens["color.v5.line"].css);
  assert.equal(app.tokens["--chat-bold-foreground"], tokens["color.v5.bright"].css);
  assert.equal(app.tokens["--chat-muted-foreground"], tokens["color.v5.muted"].css);
  assert.equal(app.tokens["--chat-inline-code"], tokens["color.v5.inline-tint"].css);
  assert.equal(app.tokens["--chat-inline-code-foreground"], tokens["color.v5.bright"].css);
  assert.equal(app.tokens["--chat-inline-code-border"], tokens["color.v5.inline-frame"].css);
  assert.equal(app.tokens["--chat-code-block"], tokens["color.v5.code-surface"].css);
  const channels = hex => hex.slice(1).match(/../g).map(c => { const v = parseInt(c, 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const luminance = hex => channels(hex).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
  assert.ok(ratio(app.tokens["--primary"], app.tokens["--background"]) >= 3, "primary controls and checkboxes remain distinct on canvas");
  assert.ok(ratio(app.tokens["--text-link"], app.tokens["--background"]) >= 4.5, "links remain readable on canvas");
  assert.ok(ratio(app.tokens["--primary-foreground"], app.tokens["--primary"]) >= 4.5, "shared primary selections and buttons remain readable");
  assert.ok(ratio(app.tokens["--theme-accent-foreground"], app.tokens["--text-link"]) >= 4.5, "accent-filled link labels remain readable");
  assert.ok(ratio(app.tokens["--tab-active-foreground"], app.tokens["--tab-active"]) >= 4.5, "active tab label remains readable");
  // Orca SettingsFormControls uses accent for the checked segment and background for the unchecked one.
  assert.notEqual(app.tokens["--accent"], app.tokens["--background"], "selected segments retain a distinct fill");
  assert.ok(ratio(app.tokens["--accent-foreground"], app.tokens["--accent"]) >= 4.5, "selected segment labels remain readable");
  assert.ok(ratio(app.tokens["--muted-foreground"], app.tokens["--accent"]) >= 4.5, "muted text on selected rows remains readable");
  assert.equal(app.tokens["--accent"], tokens["color.v5.select"].css);
  assert.equal(app.tokens["--accent-foreground"], tokens["color.v5.bright"].css);
  // Installed dark focused agent rows force 70% accent and retain ordinary foreground.
  const mix = (fg, bg, alpha) => "#" + fg.slice(1).match(/../g).map((part, i) => Math.round(parseInt(part, 16) * alpha + parseInt(bg.slice(1 + i * 2, 3 + i * 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("");
  const focusedRow = mix(app.tokens["--accent"], app.tokens["--background"], .7);
  assert.ok(ratio(app.tokens["--foreground"], focusedRow) >= 4.5, "focused agent full-opacity labels remain readable");
  // Host metadata uses foreground/70: with D-101 soft grey (#c4bbbb), it now meets normal text contrast (>= 4.5:1).
  assert.ok(ratio(mix(app.tokens["--foreground"], focusedRow, .7), focusedRow) >= 4.5, "host-dimmed metadata meets normal text contrast with D-101 soft grey");
  assert.equal(app.tokens["--card"], tokens["color.v5.canvas"].css);
  assert.equal(app.tokens["--border"], tokens["color.v5.line"].css);
  assert.equal(app.tokens["--diff-added"], tokens["color.v5.green"].css);
  assert.equal(app.tokens["--git-decoration-added"], tokens["color.v5.green"].css);
  assert.equal(app.tokens["--split-divider"], tokens["color.v5.control"].css);
});

test("Orca icon theme covers files and folders with sharp 1px square SVGs following colour.text-roles", async () => {
  const iconTheme = await readJson("ports/orca/dist/icon-theme.json");
  assert.equal(iconTheme.schemaVersion, 1);
  assert.deepEqual(Object.keys(iconTheme.icons).sort(), ["file", "folder", "folder-open"]);
  assert.notEqual(iconTheme.icons.folder, iconTheme.icons["folder-open"], "open and closed generic folder icons are distinct");
  assert.deepEqual(Object.keys(iconTheme.folderNames).sort(), Object.keys(iconTheme.folderNamesExpanded).sort(), "every named folder has an expanded icon");
  for (const [name, closedRef] of Object.entries(iconTheme.folderNames)) {
    assert.notEqual(iconTheme.folderNamesExpanded[name], closedRef, `expanded folder ${name} uses a distinct SVG from its closed state`);
  }

  const refs = [
    ...Object.values(iconTheme.icons),
    ...["fileNames", "fileExtensions", "folderNames", "folderNamesExpanded"].flatMap(map => {
      const seen = new Set();
      for (const key of Object.keys(iconTheme[map])) {
        assert.doesNotMatch(key, /[\\/]/, `${map} key ${key} must not contain path separators`);
        const lower = key.toLowerCase();
        assert.ok(!seen.has(lower), `duplicate case-insensitive key ${key} in ${map}`);
        seen.add(lower);
      }
      return Object.values(iconTheme[map]);
    }),
  ];
  assert.ok(refs.length <= 512, "within Orca's 512-mapping limit");
  const distinct = [...new Set(refs)].sort();
  assert.ok(distinct.length > 0 && distinct.length <= 512, "within Orca's 512-SVG limit");

  const folderRefs = new Set([
    iconTheme.icons.folder,
    iconTheme.icons["folder-open"],
    ...Object.values(iconTheme.folderNames),
    ...Object.values(iconTheme.folderNamesExpanded),
  ]);
  const openFolderRefs = new Set([
    iconTheme.icons["folder-open"],
    ...Object.values(iconTheme.folderNamesExpanded),
  ]);
  const rosePaints = new Set([
    tokens["color.v5.text"].css,
    tokens["color.v5.bright"].css,
    tokens["color.v5.muted"].css,
  ]);
  const redPaint = tokens["color.v5.active"].css;
  const selectPaint = tokens["color.v5.select"].css;

  for (const rel of distinct) {
    assert.match(rel, /^icons\/[a-z0-9-]+\.svg$/);
    const svg = await readText(`ports/orca/dist/${rel}`);
    assert.match(svg, /^<svg\s+xmlns="http:\/\/www\.w3\.org\/2000\/svg"\s+viewBox="0 0 16 16"/);
    assert.doesNotMatch(svg, /<!(?:DOCTYPE|ENTITY)|<text\b|\br[xy]=|stroke-linecap="round"|stroke-linejoin="round"/i, `${rel} stays sharp 1px vector geometry`);
    const strokeWidths = [...svg.matchAll(/\bstroke-width="([^"]+)"/g)].map(m => m[1]);
    assert.ok(strokeWidths.length > 0 && strokeWidths.every(w => w === "1"), `${rel} uses 1px strokes only`);
    const paints = [...svg.matchAll(/\b(?:fill|stroke)="([^"]+)"/g)].map(m => m[1].toLowerCase());
    assert.ok(paints.some(p => p !== "none"), `${rel} declares explicit paint values`);
    const isFolder = folderRefs.has(rel);
    const allowedPaints = isFolder
      ? new Set(["none", redPaint, ...(openFolderRefs.has(rel) ? [selectPaint] : []), ...rosePaints])
      : new Set(["none", ...rosePaints]);
    for (const paint of paints) {
      assert.ok(allowedPaints.has(paint), `${rel} paint ${paint} follows colour.text-roles`);
    }
    if (isFolder) {
      assert.ok(paints.includes(redPaint), `${rel} folder outline uses color.v5.active red`);
    }
  }

  const port = await readJson("ports/orca/port.json");
  const capabilities = await readJson("ports/orca/capabilities.json");
  assert.ok(port.surfaces.supported.includes("file-icons"));
  assert.equal(capabilities.surfaces["file-icons"]?.state, "supported");
});

test("Orca plugin folder README works at a pinned commit and uses relative links only", async () => {
  const port = await readJson("ports/orca/port.json");
  const filePaths = port.files.map(file => file.path);
  assert.ok(filePaths.includes("dist/README.md"), "dist/README.md is listed with plugin files");
  assert.ok(!filePaths.includes("dist/images/workspace.png"), "duplicate workspace screenshot is removed");

  const readme = await readText("ports/orca/dist/README.md");
  for (const required of [
    "![j3w1 Theme in Orca](images/cover.png)",
    "orca plugin install j3w1.theme",
    "j3w1 App",
    "j3w1 Icons",
    "j3w1 Terminal",
    "Hack Nerd Font",
    "orca plugin update j3w1.theme",
    "orca plugin uninstall j3w1.theme",
    "[Full guide](../README.md)",
  ]) {
    assert.ok(readme.includes(required), `dist/README.md includes ${required}`);
  }
  assert.doesNotMatch(readme, /https?:\/\//, "dist/README.md uses relative links only");
  assert.doesNotMatch(readme, /\b\d+\.\d+\.\d+\b/, "dist/README.md contains no version numbers");
  assert.doesNotMatch(readme, /\b[0-9a-f]{40}\b/, "dist/README.md contains no commit hashes");
});

test("Orca catalog keeps legacy j3w1.j3w1-theme frozen and lists j3w1.theme for 5.6.0", async () => {
  const plugin = await readJson("ports/orca/dist/orca-plugin.json");
  const catalog = await readJson("orca-catalog.json");
  assert.equal(catalog.catalogVersion, 2);
  assert.deepEqual(catalog.plugins.map(item => item.id), ["j3w1.theme", "j3w1.j3w1-theme"]);

  const active = catalog.plugins.find(item => item.id === "j3w1.theme");
  assert.equal(active.description, plugin.description);
  assert.equal(active.source.ref, "main");
  assert.equal(active.source.path, "ports/orca/dist");
  const latest = active.releases[0];
  assert.equal(latest.version, plugin.version);
  assert.equal(latest.name, "j3w1 Theme");
  assert.deepEqual(latest.contributes, [
    { kind: "themes", name: "j3w1 App" },
    { kind: "terminalThemes", name: "j3w1 Terminal" },
    { kind: "iconThemes", name: "j3w1 Icons" },
    { kind: "fonts", name: "Hack Nerd Font" },
  ]);
  assert.deepEqual(
    latest.images.screenshots.map(item => item.path),
    ["ports/orca/dist/images/diff.png", "ports/orca/dist/images/settings.png"],
  );

  const legacy = catalog.plugins.find(item => item.id === "j3w1.j3w1-theme");
  assert.equal(legacy.releases[0].version, "5.5.0");
  assert.equal(legacy.releases[0].commit, "e47c499fbafa8a87460ab569540aa5bee3639519");
  assert.equal(legacy.releases[0].contentHash, "c9c80fcd81799ea95d4468f9b8993ae9704d3de94a2b3e0be4be6eb3de2922a7");
});
