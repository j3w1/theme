import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import { parse as parseYaml } from "yaml";
import { contrastHex } from "../scripts/lib/contrast.mjs";
import { listFiles, readJson, readText } from "../scripts/lib/fs.mjs";
import { parsePlist } from "../scripts/lib/host-install/plist.mjs";
import { PORTS } from "../scripts/lib/port-setup.mjs";

const assertContrast = (label, fg, bg, min) => {
  assert.match(fg ?? "", /^#[0-9a-f]{6}$/i, `${label}: fg must be a 6-digit hex (got ${fg})`);
  assert.match(bg ?? "", /^#[0-9a-f]{6}$/i, `${label}: bg must be a 6-digit hex (got ${bg})`);
  const actual = contrastHex(fg, bg);
  assert.ok(actual >= min, `${label}: ${fg} on ${bg} = ${actual.toFixed(2)}:1 < ${min}:1`);
};

const parseGhostty = (text) => {
  const out = new Map();
  for (const line of text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))) {
    const at = line.indexOf("=");
    if (at < 0) continue;
    const key = line.slice(0, at).trim();
    const val = line.slice(at + 1).trim();
    if (key === "palette") {
      const [idx, hex] = val.split("=");
      out.set(`palette[${idx}]`, hex);
    } else {
      out.set(key, val);
    }
  }
  return out;
};

const parseTelegramAndroid = (text) => {
  const out = new Map();
  for (const line of text.split("\n")) {
    const m = /^([A-Za-z0-9_]+)=(-?\d+)$/.exec(line.trim());
    if (!m) continue;
    const argb = Number(m[2]) >>> 0;
    const alpha = (argb >>> 24) & 0xff;
    if (alpha !== 0xff) continue;
    out.set(m[1], `#${(argb & 0xffffff).toString(16).padStart(6, "0")}`);
  }
  return out;
};

const parseTelegramDesktop = (text) => {
  const out = new Map();
  for (const line of text.split("\n")) {
    const m = /^([A-Za-z0-9_]+):\s*(#[0-9a-fA-F]{6});/.exec(line.trim());
    if (m) out.set(m[1], m[2].toLowerCase());
  }
  return out;
};

const CHECKED_PORTS = new Set();

test("chatgpt port colours meet contrast floors", async () => {
  CHECKED_PORTS.add("chatgpt");
  const built = await readJson("ports/chatgpt/dist/presets.json");
  assert.ok(built.presets.length >= 2);
  for (const preset of built.presets) {
    const values = Object.fromEntries(preset.settings.map((row) => [row.setting, row.value]));
    assertContrast(`chatgpt ${preset.id} Foreground/Background`, values.Foreground, values.Background, 7);
    assertContrast(`chatgpt ${preset.id} Accent/Background`, values.Accent, values.Background, 4.5);
  }
});

test("claude-code port colours meet contrast floors", async () => {
  CHECKED_PORTS.add("claude-code");
  const theme = await readJson("ports/claude-code/dist/j3w1.json");
  const o = theme.overrides;
  const bg = o.composerSidebarBackground;
  assertContrast("claude-code text/bg", o.text, bg, 7);
  assertContrast("claude-code text/bashMessageBackgroundColor", o.text, o.bashMessageBackgroundColor, 7);
  assertContrast("claude-code text/selectionBg", o.text, o.selectionBg, 4.5);
  assertContrast("claude-code text/userMessageBackground", o.text, o.userMessageBackground, 4.5);
  assertContrast("claude-code text/diffAdded", o.text, o.diffAdded, 7);
  assertContrast("claude-code text/diffRemoved", o.text, o.diffRemoved, 7);
  for (const key of ["error", "success", "warning", "permission", "claude", "suggestion", "autoAccept", "inactive", "subtle", "merged", "planMode"]) {
    if (o[key]) assertContrast(`claude-code ${key}/bg`, o[key], bg, 4.5);
  }
  for (const key of ["bashBorder", "promptBorder", "promptBorderShimmer"]) {
    if (o[key]) assertContrast(`claude-code ${key}/bg`, o[key], bg, 3);
  }
});

test("codex port colours meet contrast floors across globals and syntax scopes", async () => {
  CHECKED_PORTS.add("codex");
  const plist = parsePlist(await readText("ports/codex/dist/j3w1.tmTheme"));
  const [globals, ...scopes] = plist.settings;
  const bg = globals.settings.background;
  assertContrast("codex foreground/bg", globals.settings.foreground, bg, 7);
  assertContrast("codex caret/bg", globals.settings.caret, bg, 3);
  assertContrast("codex lineHighlight fg/bg", globals.settings.foreground, globals.settings.lineHighlight, 7);
  assert.ok(scopes.length > 0);
  for (const scope of scopes) {
    if (scope.settings.foreground) {
      assertContrast(`codex scope ${scope.name}`, scope.settings.foreground, scope.settings.background ?? bg, 4.5);
    }
  }
  // Codex keeps code colours on added and removed lines.
  for (const name of ["Inserted", "Deleted"]) {
    const fill = scopes.find((scope) => scope.name === name).settings.background;
    for (const scope of scopes) {
      if (!scope.settings.foreground || scope.settings.background) continue;
      assertContrast(`codex scope ${scope.name} on ${name}`, scope.settings.foreground, fill, 4.5);
    }
  }
});

test("ghostty port colours meet contrast floors", async () => {
  CHECKED_PORTS.add("ghostty");
  const g = parseGhostty(await readText("ports/ghostty/dist/j3w1"));
  const bg = g.get("background");
  assertContrast("ghostty fg/bg", g.get("foreground"), bg, 7);
  assertContrast("ghostty cursor/bg", g.get("cursor-color"), bg, 3);
  assertContrast("ghostty cursor-text/cursor", g.get("cursor-text"), g.get("cursor-color"), 4.5);
  assertContrast("ghostty selection fg/bg", g.get("selection-foreground"), g.get("selection-background"), 4.5);
  for (let i = 1; i <= 15; i += 1) {
    assertContrast(`ghostty palette[${i}]/bg`, g.get(`palette[${i}]`), bg, i === 8 ? 3 : 4.5);
  }
});

test("obsidian port colours meet contrast floors", async () => {
  CHECKED_PORTS.add("obsidian");
  const root = postcss.parse(await readText("ports/obsidian/dist/theme.css"));
  const vars = new Map();
  root.walkRules((rule) => {
    if (!rule.selector.includes(".theme-dark")) return;
    rule.walkDecls((decl) => {
      if (decl.prop.startsWith("--") && /^#[0-9a-f]{6}$/i.test(decl.value.trim())) {
        if (!vars.has(decl.prop)) vars.set(decl.prop, decl.value.trim().toLowerCase());
      }
    });
  });
  const bg = vars.get("--background-primary");
  const bg2 = vars.get("--background-secondary");
  assertContrast("obsidian text-normal/bg-primary", vars.get("--text-normal"), bg, 7);
  assertContrast("obsidian text-normal/bg-secondary", vars.get("--text-normal"), bg2, 7);
  for (const prop of ["--text-muted", "--text-faint", "--link-color", "--text-error", "--text-success", "--text-warning"]) {
    if (vars.has(prop)) assertContrast(`obsidian ${prop}/bg-primary`, vars.get(prop), bg, 4.5);
  }
  assertContrast("obsidian text-on-accent/interactive-accent", vars.get("--text-on-accent"), vars.get("--interactive-accent"), 4.5);
  const inactiveTab = new Map();
  root.walkRules(".theme-dark:not(.is-focused) .workspace-tab-header-container .workspace-tab-header.is-active", (rule) => {
    rule.walkDecls((decl) => { inactiveTab.set(decl.prop, decl.value.trim()); });
  });
  assertContrast("obsidian inactive tab indicator/fill", inactiveTab.get("border-bottom-color"), inactiveTab.get("background-color"), 3);
});

test("orca port colours meet contrast floors across app, syntax, terminal, and prompt", async () => {
  CHECKED_PORTS.add("orca");
  const app = await readJson("ports/orca/dist/app-theme.json");
  const term = (await readJson("ports/orca/dist/terminal-theme.json")).terminal;
  const bg = app.tokens["--background"];
  assertContrast("orca --foreground/--background", app.tokens["--foreground"], bg, 7);
  assertContrast("orca --primary/--background", app.tokens["--primary"], bg, 4.5);
  assertContrast("orca --primary-foreground/--primary", app.tokens["--primary-foreground"], app.tokens["--primary"], 4.5);
  assertContrast("orca --accent-foreground/--accent", app.tokens["--accent-foreground"], app.tokens["--accent"], 4.5);
  for (const key of ["--diff-added-background", "--diff-removed-background", "--diff-added-emphasis", "--diff-removed-emphasis"]) {
    assertContrast(`orca --foreground/${key}`, app.tokens["--foreground"], app.tokens[key], 4.5);
  }
  for (const rule of app.tokenColors) {
    if (rule.settings?.foreground) {
      assertContrast(`orca syntax ${rule.name}`, rule.settings.foreground, app.tokens["--editor-surface"], 4.5);
      for (const key of ["--diff-added-background", "--diff-removed-background"]) {
        assertContrast(`orca syntax ${rule.name} on ${key}`, rule.settings.foreground, app.tokens[key], 4.5);
      }
    }
  }
  assertContrast("orca terminal fg/bg", term.foreground, term.background, 7);
  for (const key of ["red", "green", "yellow", "blue", "magenta", "cyan", "white", "brightRed", "brightGreen", "brightYellow", "brightBlue", "brightMagenta", "brightCyan", "brightWhite"]) {
    assertContrast(`orca terminal.${key}/bg`, term[key], term.background, 4.5);
  }
  assertContrast("orca terminal.brightBlack/bg", term.brightBlack, term.background, 3);
  const zsh = await readText("ports/orca/dist/agnoster.zsh");
  const prompt = Object.fromEntries([...zsh.matchAll(/^(AGNOSTER_[A-Z_]+)='(#[0-9a-f]{6})'$/gm)].map((m) => [m[1], m[2]]));
  assertContrast("orca prompt DIR fg/bg", prompt.AGNOSTER_DIR_FG, prompt.AGNOSTER_DIR_BG, 4.5);
  assertContrast("orca prompt GIT_CLEAN fg/bg", prompt.AGNOSTER_GIT_CLEAN_FG, prompt.AGNOSTER_GIT_CLEAN_BG, 4.5);
  assertContrast("orca prompt GIT_DIRTY fg/bg", prompt.AGNOSTER_GIT_DIRTY_FG, prompt.AGNOSTER_GIT_DIRTY_BG, 4.5);
});

test("telegram port colours meet contrast floors on Desktop and Android", async () => {
  CHECKED_PORTS.add("telegram");
  const d = parseTelegramDesktop(await readText("ports/telegram/dist/j3w1.tdesktop-theme"));
  assertContrast("telegram desktop windowFg/windowBg", d.get("windowFg"), d.get("windowBg"), 7);
  assertContrast("telegram desktop windowSubTextFg/windowBg", d.get("windowSubTextFg"), d.get("windowBg"), 4.5);
  assertContrast("telegram desktop windowActiveTextFg/windowBg", d.get("windowActiveTextFg"), d.get("windowBg"), 4.5);
  assertContrast("telegram desktop historyTextInFg/msgInBg", d.get("historyTextInFg"), d.get("msgInBg"), 7);
  assertContrast("telegram desktop historyTextOutFg/msgOutBg", d.get("historyTextOutFg"), d.get("msgOutBg"), 7);
  assertContrast("telegram desktop windowFgActive/activeButtonBg", d.get("windowFgActive"), d.get("activeButtonBg"), 4.5);

  const a = parseTelegramAndroid(await readText("ports/telegram/dist/j3w1.attheme"));
  assertContrast("telegram android text/bg", a.get("windowBackgroundWhiteBlackText"), a.get("windowBackgroundWhite"), 7);
  assertContrast("telegram android grayText/bg", a.get("windowBackgroundWhiteGrayText"), a.get("windowBackgroundWhite"), 4.5);
  assertContrast("telegram android inText/inBubble", a.get("chat_messageTextIn"), a.get("chat_inBubble"), 7);
  assertContrast("telegram android outText/outBubble", a.get("chat_messageTextOut"), a.get("chat_outBubble"), 7);
  assertContrast("telegram android buttonText/addButton", a.get("featuredStickers_buttonText"), a.get("featuredStickers_addButton"), 4.5);
});

test("warp port colours meet contrast floors", async () => {
  CHECKED_PORTS.add("warp");
  const warp = parseYaml(await readText("ports/warp/dist/j3w1.yaml"));
  const bg = warp.background;
  assertContrast("warp fg/bg", warp.foreground, bg, 7);
  assertContrast("warp cursor/bg", warp.cursor, bg, 3);
  assertContrast("warp accent/bg", warp.accent, bg, 4.5);
  for (const [group, slots] of Object.entries(warp.terminal_colors)) {
    for (const [slot, hex] of Object.entries(slots)) {
      if (group === "normal" && slot === "black") continue;
      assertContrast(`warp ${group}.${slot}/bg`, hex, bg, group === "bright" && slot === "black" ? 3 : 4.5);
    }
  }
});

test("windows port colours meet contrast floors across terminal, settings, and Markdown", async () => {
  CHECKED_PORTS.add("windows");
  const scheme = (await readJson("ports/windows/dist/terminal-fragment.json")).schemes[0];
  const bg = scheme.background;
  assertContrast("windows terminal fg/bg", scheme.foreground, bg, 7);
  assertContrast("windows terminal cursor/bg", scheme.cursorColor, bg, 3);
  for (const key of ["red", "green", "yellow", "blue", "purple", "cyan", "white", "brightRed", "brightGreen", "brightYellow", "brightBlue", "brightPurple", "brightCyan", "brightWhite"]) {
    assertContrast(`windows terminal.${key}/bg`, scheme[key], bg, 4.5);
  }
  assertContrast("windows terminal.brightBlack/bg", scheme.brightBlack, bg, 3);

  const settings = (await readJson("ports/windows/dist/windows-settings.json")).values;
  const canvas = settings["native.desktop"];
  assertContrast("windows native.foreground/desktop", settings["native.foreground"], canvas, 7);
  for (const key of ["native.heading", "native.bright", "native.highlight", "native.muted", "native.accent"]) {
    assertContrast(`windows ${key}/desktop`, settings[key], canvas, 4.5);
  }
  assertContrast("windows native.highlight/selection", settings["native.highlight"], settings["native.selection"], 7);
  assertContrast("windows powertoys.number/inactive", settings["powertoys.number"], settings["powertoys.inactive"], 7);
  assertContrast("windows powertoys.border/desktop", settings["powertoys.border"], canvas, 3);
  const mdCss = await readText("ports/windows/dist/markdown-theme.css");
  const mdBody = /html,body\{background:(#[0-9a-f]{6});color:(#[0-9a-f]{6})\}/i.exec(mdCss);
  assert.ok(mdBody, "windows markdown-theme.css declares body background and color");
  assertContrast("windows markdown prose/canvas", mdBody[2], mdBody[1], 7);
  const mdHeading = /h1,h2,h3,h4,h5,h6\{color:(#[0-9a-f]{6})\}/i.exec(mdCss);
  assert.ok(mdHeading, "windows markdown-theme.css declares heading color");
  assertContrast("windows markdown heading/canvas", mdHeading[1], mdBody[1], 7);
  const mdLink = /\ba\{color:(#[0-9a-f]{6});/i.exec(mdCss);
  assert.ok(mdLink, "windows markdown-theme.css declares link color");
  assertContrast("windows markdown link/canvas", mdLink[1], mdBody[1], 4.5);
});

test("every port directory on disk has a colour contrast check", async () => {
  const dirs = [...new Set((await listFiles("ports")).map((f) => f.split("/")[1]).filter((d) => d && !d.endsWith(".md")))].sort();
  assert.deepEqual([...CHECKED_PORTS].sort(), dirs);
  assert.deepEqual(dirs, [...PORTS].sort());
});
