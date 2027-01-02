/* Orca 1.4.253 data plugin. Native keys and scope selectors live in the port
   source; every colour resolves through the same canonical mapping as the
   legacy Ghostty import. No plugin code or permissions are needed. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hexOf } from "./color.mjs";
import { repoRoot, stableJson } from "./fs.mjs";
import { orcaIconArtifacts } from "./orca-icons.mjs";

const ORCA_DESCRIPTION =
  "Black-and-red dark theme for Orca: app, editor, terminal and file icons, plus Hack Nerd Font. Turn each part on with Use now; pick the font in Settings > Appearance.";

const ORCA_IMAGES = [
  "icon.png",
  "cover.png",
  "diff.png",
  "settings.png",
];

const ORCA_DIST_README = [
  "# j3w1 Theme for Orca",
  "",
  "A true-black dark theme with red accents: app, code editor, terminal, file icons and",
  "Hack Nerd Font. Colours and fonts only; nothing runs.",
  "",
  "![j3w1 Theme in Orca](images/cover.png)",
  "",
  "## Install",
  "",
  "In Orca open Settings > Plugins, find **j3w1 Theme** and install it. Or:",
  "",
  "```sh",
  "orca plugin install j3w1.theme",
  "```",
  "",
  "On Linux the command is `orca-ide`.",
  "",
  "## Turn it on",
  "",
  "On the plugin page, press the three **Use now** buttons: **j3w1 App**, **j3w1 Icons**,",
  "**j3w1 Terminal**. The app theme needs Dark mode; leave the dark editor theme on",
  "\"Same as app theme\".",
  "",
  "**Font:** in Settings > Appearance pick **Hack Nerd Font** for the interface, terminal",
  "and editor fonts.",
  "",
  "## Update",
  "",
  "```sh",
  "orca plugin update j3w1.theme",
  "```",
  "",
  "Orca may show a code and ask you to run the command again with `--approve`.",
  "",
  "## Remove",
  "",
  "Pick your earlier themes and fonts in Settings > Appearance, then:",
  "",
  "```sh",
  "orca plugin uninstall j3w1.theme",
  "```",
  "",
  "[Full guide](../README.md)",
  "",
].join("\n");

const ORCA_FONTS = [
  { file: "HackNerdFont-Regular.woff2", weight: "400", style: "normal" },
  { file: "HackNerdFont-Bold.woff2", weight: "700", style: "normal" },
  { file: "HackNerdFont-Italic.woff2", weight: "400", style: "italic" },
  { file: "HackNerdFont-BoldItalic.woff2", weight: "700", style: "italic" },
];

export function orcaArtifacts(args, ghosttyConfig) {
  const { manifest, mapping, source, resolved } = args;
  const native = new Map();
  for (const [role, keys] of Object.entries(mapping.mappings)) {
    for (const key of keys) {
      if (native.has(key)) throw new Error(`ports/orca: duplicate native key ${key}`);
      native.set(key, role);
    }
  }
  const consumed = new Set();
  const color = key => {
    const role = native.get(key), token = resolved.get(role);
    const value = token && hexOf(token);
    if (!value || (token.resolved?.alpha ?? 1) !== 1) throw new Error(`ports/orca: missing opaque mapped colour ${key}`);
    consumed.add(key);
    // Orca paints this behind editor text and find matches. Keep the mapped RGB at 80% opacity.
    return key === "app.tokens.--editor-selection" ? `${value}cc` : value;
  };
  const app = { schemaVersion: 1, base: "dark", tokens: Object.fromEntries(source.appTokens.map(key => [key, color(`app.tokens.${key}`)])), tokenColors: source.scopes.map(({ name, scope, fontStyle }) => ({ name, scope, settings: { foreground: color(`app.tokenColors.${name}.foreground`), ...(fontStyle ? { fontStyle } : {}) } })) };
  const terminal = { schemaVersion: 1, mode: "dark", terminal: Object.fromEntries(source.terminalKeys.map(key => [key, color(`terminal.${key}`)])) };
  const lsColors = source.lsColorTypes.map(key => {
    if (!/^[a-z]{2}$/.test(key)) throw new Error(`ports/orca: invalid LS_COLORS type ${key}`);
    const hex = color(`shell.LS_COLORS.${key}`);
    return `${key}=38;2;${[1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16)).join(";")}`;
  });
  const prompt = [
    "# Generated from canonical j3w1 roles; source after loading the Agnoster theme.",
    "# Prompt branding is independent of semantic ANSI green for diffs and status.",
    ...source.promptVariables.map(key => {
      if (!/^AGNOSTER_[A-Z_]+$/.test(key)) throw new Error(`ports/orca: invalid prompt variable ${key}`);
      return `${key}='${color(`prompt.${key}`)}'`;
    }),
    "",
    "# GNU ls type colours; preserve executable, permission and extension rules.",
    "# Filter our owned types so sourcing this file again remains idempotent.",
    "() {",
    "  local entry",
    "  local -a retained",
    '  for entry in "${(@s.:.)LS_COLORS}"; do',
    `    case "$entry" in ${source.lsColorTypes.map(key => `${key}=*`).join("|")}) ;; *) retained+=("$entry") ;; esac`,
    "  done",
    `  export LS_COLORS="\${(j.:.)retained}\${retained:+:}${lsColors.join(":")}"`,
    "}",
    "",
  ].join("\n");
  const legacy = { mappings: {} };
  for (const [role, keys] of Object.entries(mapping.mappings)) {
    const remaining = keys.filter(key => !consumed.has(key));
    if (remaining.length) legacy.mappings[role] = remaining;
  }
  const plugin = {
    manifestVersion: 2,
    id: "theme",
    name: "j3w1 Theme",
    version: manifest.version,
    description: ORCA_DESCRIPTION,
    repository: "https://github.com/j3w1/theme",
    homepage: "https://j3w1.github.io/theme/",
    license: "MIT",
    icon: "images/icon.png",
    cover: {
      path: "images/cover.png",
      alt: "j3w1 true-black OLED dark theme in Orca: TypeScript editor with rose text and darker rose second lines, file tree with red folder outlines and rose file icons, and terminal with Hack Nerd Font",
    },
    screenshots: [
      {
        path: "images/diff.png",
        alt: "j3w1 theme on Orca's Source Control diff view showing green additions and red deletions on a true-black canvas",
        caption: "Source Control diff with semantic green and red",
        theme: "dark",
      },
      {
        path: "images/settings.png",
        alt: "j3w1 App theme, j3w1 Icons theme, and bundled Hack Nerd Font selected in Orca Appearance and Terminal settings",
        caption: "j3w1 App, j3w1 Icons, and bundled Hack Nerd Font in Settings",
        theme: "dark",
      },
    ],
    engines: { orca: ">=1.4.253" },
    execution: "data",
    contributes: {
      themes: [{ id: "j3w1-dark", title: "j3w1 App", path: "app-theme.json" }],
      terminalThemes: [{ id: "j3w1-terminal", title: "j3w1 Terminal", path: "terminal-theme.json" }],
      iconThemes: [{ id: "j3w1-icons", title: "j3w1 Icons", path: "icon-theme.json" }],
      fonts: [
        {
          family: "Hack Nerd Font",
          faces: ORCA_FONTS.map(({ file, weight, style }) => ({
            path: `fonts/${file}`,
            weight,
            style,
          })),
        },
      ],
    },
  };
  const images = ORCA_IMAGES.map(name => ({
    path: `dist/images/${name}`,
    bytes: readFileSync(join(repoRoot, "ports/orca/src/images", name)),
  }));
  const fonts = [
    ...ORCA_FONTS.map(({ file }) => ({
      path: `dist/fonts/${file}`,
      bytes: readFileSync(join(repoRoot, "fonts/hack-nerd-font/woff2-full", file)),
    })),
    {
      path: "dist/fonts/HACK-NERD-FONT-LICENSE.md",
      bytes: readFileSync(join(repoRoot, "fonts/hack-nerd-font/LICENSE.md")),
    },
  ];
  return [
    { path: "dist/config.ghostty", text: ghosttyConfig({ ...args, mapping: legacy }) },
    { path: "dist/agnoster.zsh", text: prompt },
    { path: "dist/README.md", text: ORCA_DIST_README },
    ...[["orca-plugin.json", plugin], ["app-theme.json", app], ["terminal-theme.json", terminal]].map(([name, value]) => ({ path: `dist/${name}`, text: stableJson(value) })),
    ...orcaIconArtifacts(resolved),
    ...images,
    ...fonts,
  ];
}
