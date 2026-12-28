/* Sharp 1px square SVG icon theme for the Orca data plugin.
   Every colour resolves from approved canonical colour roles; no literal hex
   values, no radii, no gradients, and no <text> elements (Orca's SVG sanitizer
   allows only static vector shapes). */
import { hexOf } from "./color.mjs";
import { stableJson } from "./fs.mjs";

const DOC_FRAME = "M2.5 1.5H10.5V4.5H13.5V14.5H2.5Z";
const FOLDER_FRAME = "M1.5 2.5H6.5V4.5H14.5V13.5H1.5Z";
const FOLDER_FILL = "M2 3H6V5H14V13H2Z";

function svgDoc(body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="none" shape-rendering="crispEdges">${body}</svg>\n`;
}

function strokePath(d, color) {
  return `<path d="${d}" stroke="${color}" stroke-width="1" stroke-linecap="square" stroke-linejoin="miter"/>`;
}

function fillRect(x, y, width, height, color) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"/>`;
}

function folderSvg(stroke, mark, open, selectFill) {
  const parts = [];
  if (open) parts.push(`<path d="${FOLDER_FILL}" fill="${selectFill}"/>`);
  parts.push(strokePath(FOLDER_FRAME, stroke));
  if (open) parts.push(strokePath("M1.5 6.5H14.5", stroke));
  if (mark) parts.push(mark);
  return svgDoc(parts.join(""));
}

function fileSvg(frameColor, inner) {
  return svgDoc(`${strokePath(DOC_FRAME, frameColor)}${inner}`);
}

export const ORCA_ICON_ROLES = {
  text: "color.v5.text",
  bright: "color.v5.bright",
  muted: "color.v5.muted",
  active: "color.v5.active",
  select: "color.v5.select",
  fn: "color.v5.syntax-function",
  num: "color.v5.syntax-number",
  str: "color.v5.syntax-string",
  type: "color.v5.syntax-type",
  kw: "color.v5.syntax-keyword",
  tag: "color.v5.syntax-tag",
};

export const ORCA_ICON_THEME = {
  schemaVersion: 1,
  icons: {
    file: "icons/file.svg",
    folder: "icons/folder.svg",
    "folder-open": "icons/folder-open.svg",
  },
  fileNames: {
    ".editorconfig": "icons/file-yaml.svg",
    ".env": "icons/file-yaml.svg",
    ".env.example": "icons/file-yaml.svg",
    ".env.local": "icons/file-yaml.svg",
    ".gitattributes": "icons/file-git.svg",
    ".gitignore": "icons/file-git.svg",
    ".gitkeep": "icons/file-git.svg",
    ".gitmodules": "icons/file-git.svg",
    ".npmrc": "icons/file-yaml.svg",
    ".nvmrc": "icons/file-yaml.svg",
    "agents.md": "icons/file-md.svg",
    "bun.lock": "icons/file-lock.svg",
    "bun.lockb": "icons/file-lock.svg",
    "cargo.lock": "icons/file-lock.svg",
    "cargo.toml": "icons/file-lock.svg",
    "changelog.md": "icons/file-md.svg",
    "docker-compose.yaml": "icons/file-sh.svg",
    "docker-compose.yml": "icons/file-sh.svg",
    dockerfile: "icons/file-sh.svg",
    "jsconfig.json": "icons/file-yaml.svg",
    justfile: "icons/file-sh.svg",
    license: "icons/file-md.svg",
    "license.md": "icons/file-md.svg",
    makefile: "icons/file-sh.svg",
    "package-lock.json": "icons/file-lock.svg",
    "package.json": "icons/file-lock.svg",
    "pnpm-lock.yaml": "icons/file-lock.svg",
    "pnpm-workspace.yaml": "icons/file-lock.svg",
    "readme.md": "icons/file-md.svg",
    "tsconfig.json": "icons/file-yaml.svg",
    "yarn.lock": "icons/file-lock.svg",
  },
  fileExtensions: {
    astro: "icons/file-vue.svg",
    avif: "icons/file-media.svg",
    bash: "icons/file-sh.svg",
    bat: "icons/file-sh.svg",
    c: "icons/file-code.svg",
    cfg: "icons/file-yaml.svg",
    cjs: "icons/file-js.svg",
    cmd: "icons/file-sh.svg",
    conf: "icons/file-yaml.svg",
    cpp: "icons/file-code.svg",
    css: "icons/file-css.svg",
    cts: "icons/file-ts.svg",
    "d.ts": "icons/file-ts.svg",
    diff: "icons/file-git.svg",
    env: "icons/file-yaml.svg",
    fish: "icons/file-sh.svg",
    gif: "icons/file-media.svg",
    go: "icons/file-code.svg",
    gql: "icons/file-json.svg",
    graphql: "icons/file-json.svg",
    gz: "icons/file-media.svg",
    h: "icons/file-code.svg",
    hpp: "icons/file-code.svg",
    htm: "icons/file-html.svg",
    html: "icons/file-html.svg",
    ico: "icons/file-media.svg",
    ini: "icons/file-yaml.svg",
    java: "icons/file-code.svg",
    jpeg: "icons/file-media.svg",
    jpg: "icons/file-media.svg",
    js: "icons/file-js.svg",
    json: "icons/file-json.svg",
    json5: "icons/file-json.svg",
    jsonc: "icons/file-json.svg",
    jsonl: "icons/file-json.svg",
    jsx: "icons/file-js.svg",
    kt: "icons/file-code.svg",
    less: "icons/file-css.svg",
    lock: "icons/file-lock.svg",
    lua: "icons/file-code.svg",
    md: "icons/file-md.svg",
    mdx: "icons/file-md.svg",
    mjs: "icons/file-js.svg",
    mts: "icons/file-ts.svg",
    ndjson: "icons/file-json.svg",
    otf: "icons/file-media.svg",
    patch: "icons/file-git.svg",
    pcss: "icons/file-css.svg",
    pdf: "icons/file-media.svg",
    php: "icons/file-code.svg",
    png: "icons/file-media.svg",
    ps1: "icons/file-sh.svg",
    psd1: "icons/file-sh.svg",
    psm1: "icons/file-sh.svg",
    py: "icons/file-code.svg",
    pyi: "icons/file-code.svg",
    rb: "icons/file-code.svg",
    rs: "icons/file-code.svg",
    rst: "icons/file-md.svg",
    sass: "icons/file-css.svg",
    scss: "icons/file-css.svg",
    sh: "icons/file-sh.svg",
    "spec.js": "icons/file-test.svg",
    "spec.jsx": "icons/file-test.svg",
    "spec.mjs": "icons/file-test.svg",
    "spec.ts": "icons/file-test.svg",
    "spec.tsx": "icons/file-test.svg",
    sql: "icons/file-code.svg",
    svelte: "icons/file-vue.svg",
    svg: "icons/file-html.svg",
    tar: "icons/file-media.svg",
    "test.cjs": "icons/file-test.svg",
    "test.js": "icons/file-test.svg",
    "test.jsx": "icons/file-test.svg",
    "test.mjs": "icons/file-test.svg",
    "test.ts": "icons/file-test.svg",
    "test.tsx": "icons/file-test.svg",
    tgz: "icons/file-media.svg",
    toml: "icons/file-yaml.svg",
    ts: "icons/file-ts.svg",
    tsx: "icons/file-ts.svg",
    ttf: "icons/file-media.svg",
    txt: "icons/file-md.svg",
    vue: "icons/file-vue.svg",
    webp: "icons/file-media.svg",
    woff: "icons/file-media.svg",
    woff2: "icons/file-media.svg",
    xml: "icons/file-html.svg",
    yaml: "icons/file-yaml.svg",
    yml: "icons/file-yaml.svg",
    zig: "icons/file-code.svg",
    zip: "icons/file-media.svg",
    zsh: "icons/file-sh.svg",
  },
  folderNames: {
    ".git": "icons/folder-git.svg",
    ".github": "icons/folder-git.svg",
    ".orca": "icons/folder-git.svg",
    ".vscode": "icons/folder-git.svg",
    __tests__: "icons/folder-test.svg",
    app: "icons/folder-src.svg",
    components: "icons/folder-src.svg",
    config: "icons/folder-git.svg",
    doc: "icons/folder-docs.svg",
    docs: "icons/folder-docs.svg",
    examples: "icons/folder-docs.svg",
    lib: "icons/folder-src.svg",
    packages: "icons/folder-src.svg",
    ports: "icons/folder-src.svg",
    references: "icons/folder-docs.svg",
    schemas: "icons/folder-git.svg",
    scripts: "icons/folder-src.svg",
    spec: "icons/folder-test.svg",
    specs: "icons/folder-test.svg",
    src: "icons/folder-src.svg",
    test: "icons/folder-test.svg",
    tests: "icons/folder-test.svg",
  },
  folderNamesExpanded: {
    ".git": "icons/folder-git-open.svg",
    ".github": "icons/folder-git-open.svg",
    ".orca": "icons/folder-git-open.svg",
    ".vscode": "icons/folder-git-open.svg",
    __tests__: "icons/folder-test-open.svg",
    app: "icons/folder-src-open.svg",
    components: "icons/folder-src-open.svg",
    config: "icons/folder-git-open.svg",
    doc: "icons/folder-docs-open.svg",
    docs: "icons/folder-docs-open.svg",
    examples: "icons/folder-docs-open.svg",
    lib: "icons/folder-src-open.svg",
    packages: "icons/folder-src-open.svg",
    ports: "icons/folder-src-open.svg",
    references: "icons/folder-docs-open.svg",
    schemas: "icons/folder-git-open.svg",
    scripts: "icons/folder-src-open.svg",
    spec: "icons/folder-test-open.svg",
    specs: "icons/folder-test-open.svg",
    src: "icons/folder-src-open.svg",
    test: "icons/folder-test-open.svg",
    tests: "icons/folder-test-open.svg",
  },
};

export function orcaIconArtifacts(resolved) {
  const c = Object.fromEntries(
    Object.entries(ORCA_ICON_ROLES).map(([name, role]) => {
      const token = resolved.get(role);
      const value = token && hexOf(token);
      if (!value || (token.resolved?.alpha ?? 1) !== 1) {
        throw new Error(`ports/orca: missing opaque icon colour role ${role}`);
      }
      return [name, value];
    }),
  );

  const srcMark = strokePath("M5.5 8.5H4.5V11.5H5.5 M10.5 8.5H11.5V11.5H10.5 M7.5 8.5V11.5", c.fn);
  const testMark = strokePath("M5.5 10.5H6.5V11.5H8.5V9.5H10.5V8.5", c.str);
  const docsMark = strokePath("M4.5 8.5H11.5 M4.5 10.5H9.5", c.num);
  const gitMark = `${strokePath("M5.5 8.5V11.5 M5.5 9.5H10.5V8.5", c.active)}${fillRect(5, 8, 2, 2, c.active)}${fillRect(10, 8, 2, 2, c.active)}`;

  const svgs = {
    "folder.svg": folderSvg(c.text, "", false, c.select),
    "folder-open.svg": folderSvg(c.bright, "", true, c.select),
    "folder-src.svg": folderSvg(c.text, srcMark, false, c.select),
    "folder-src-open.svg": folderSvg(c.bright, srcMark, true, c.select),
    "folder-test.svg": folderSvg(c.text, testMark, false, c.select),
    "folder-test-open.svg": folderSvg(c.bright, testMark, true, c.select),
    "folder-docs.svg": folderSvg(c.text, docsMark, false, c.select),
    "folder-docs-open.svg": folderSvg(c.bright, docsMark, true, c.select),
    "folder-git.svg": folderSvg(c.text, gitMark, false, c.select),
    "folder-git-open.svg": folderSvg(c.bright, gitMark, true, c.select),
    "file.svg": fileSvg(c.text, strokePath("M4.5 7.5H11.5 M4.5 10.5H9.5", c.muted)),
    "file-ts.svg": fileSvg(c.fn, strokePath("M4.5 7.5H6.5 M5.5 7.5V12.5 M11.5 7.5H8.5V9.5H11.5V12.5H8.5", c.fn)),
    "file-js.svg": fileSvg(c.num, strokePath("M6.5 7.5V12.5H4.5V10.5 M11.5 7.5H8.5V9.5H11.5V12.5H8.5", c.num)),
    "file-vue.svg": fileSvg(c.str, strokePath("M4.5 7.5V9.5H6.5V11.5H9.5V9.5H11.5V7.5", c.str)),
    "file-html.svg": fileSvg(c.tag, strokePath("M6.5 7.5H5.5V9.5H4.5 M4.5 10.5H5.5V12.5H6.5 M9.5 7.5H10.5V9.5H11.5 M11.5 10.5H10.5V12.5H9.5", c.tag)),
    "file-css.svg": fileSvg(c.type, strokePath("M6.5 7.5V12.5 M9.5 7.5V12.5 M4.5 8.5H11.5 M4.5 11.5H11.5", c.type)),
    "file-json.svg": fileSvg(c.num, strokePath("M6.5 7.5H5.5V9.5H4.5V10.5H5.5V12.5H6.5 M9.5 7.5H10.5V9.5H11.5V10.5H10.5V12.5H9.5", c.num)),
    "file-yaml.svg": fileSvg(c.muted, strokePath("M4.5 7.5H5.5 M7.5 7.5H11.5 M4.5 10.5H5.5 M7.5 10.5H10.5", c.num)),
    "file-md.svg": fileSvg(c.bright, strokePath("M4.5 12.5V7.5H6.5V9.5H9.5V7.5H11.5V12.5", c.bright)),
    "file-sh.svg": fileSvg(c.str, strokePath("M4.5 7.5H5.5V9.5H6.5V10.5H5.5V12.5H4.5 M8.5 12.5H11.5", c.str)),
    "file-code.svg": fileSvg(c.kw, `${strokePath("M6.5 7.5H4.5V12.5H6.5 M9.5 7.5H11.5V12.5H9.5", c.kw)}${fillRect(7, 9, 2, 2, c.kw)}`),
    "file-test.svg": fileSvg(c.str, strokePath("M4.5 10.5H5.5V11.5H7.5V9.5H9.5V7.5H11.5", c.str)),
    "file-git.svg": fileSvg(c.active, `${strokePath("M5.5 7.5V12.5 M5.5 9.5H10.5V7.5", c.active)}${fillRect(5, 7, 2, 2, c.active)}${fillRect(5, 11, 2, 2, c.active)}${fillRect(10, 7, 2, 2, c.active)}`),
    "file-lock.svg": fileSvg(c.muted, `${strokePath("M6.5 9.5V7.5H9.5V9.5", c.active)}<rect x="5.5" y="9.5" width="5" height="3" stroke="${c.active}" stroke-width="1"/>`),
    "file-media.svg": fileSvg(c.type, `<rect x="4.5" y="7.5" width="7" height="5" stroke="${c.type}" stroke-width="1"/>${strokePath("M6.5 9.5H7.5 M8.5 10.5H10.5", c.type)}`),
  };

  return [
    { path: "dist/icon-theme.json", text: stableJson(ORCA_ICON_THEME) },
    ...Object.entries(svgs).map(([name, text]) => ({ path: `dist/icons/${name}`, text })),
  ];
}
