// J3CodeEditor against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 12: Editable (#000) and Read-only in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-code-editor`;

const A73_LINE_HEIGHT =
  "Analyst A73 (A15 + A25 + A50.1 + A53): v1.38 #states inherits line-height:1.6 from docs-page article.j3-prose (html:3113) while kit uses J3Provider body line-height (18px at s1); root/view/surface hold no direct text, 0 changed pixels";
const A73_FONT_FAMILY =
  "Analyst A73: v1.38 hardcodes Hack Nerd Font, monospace (html:1642) while kit uses var(--v5-type-mono) with CJK fallback; resolved font-face is identical (Hack Nerd Font), 0 changed pixels";
const V5_MONO =
  '"Hack Nerd Font", "Hack Nerd Font Mono", "J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", monospace';

export default {
  id: "j3codeeditor",
  route: "/components/j3codeeditor/",
  v138: { hash: "j3codeeditor" },
  kit: {
    fixture: "/tests/browser/parity-code-editor.ts",
    component: "J3CodeEditor",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    toolbar: ":is(.j3-compact, .j3-code-editor-toolbar)",
    view: ":is(.j3-editor-view, .j3-code-editor-view)",
    surface: ":is(.j3-editor-surface, .j3-code-editor-surface)",
    paint: ":is(.j3-code-paint, .j3-code-editor-paint)",
    editor: ":is(textarea.j3-editor, textarea.j3-code-editor-input)",
  },
  states: {
    editable: { inventory: "Editable (#000)", drive: "rest", v138: stateUnit(1), kit: "#pc-ce-editable" },
    readonly: { inventory: "Read-only", drive: "rest", v138: stateUnit(2), kit: "#pc-ce-readonly" },
  },
  allow: [
    ...["root", "view", "surface"].flatMap((part) =>
      [
        [0.8, "s0-8", "16.64px", "14.4px"],
        [1, "s1", "20.8px", "18px"],
        [1.15, "s1-15", "23.92px", "20.7px"],
        [1.3, "s1-3", "27.04px", "23.4px"],
        [2, "s2", "41.6px", "36px"],
      ].map(([scale, slug, v138, kit]) => ({
        id: `a73-${part}-line-height-${slug}`,
        ruling: A73_LINE_HEIGHT,
        cause: "Docs prose wrapper inherits line-height:1.6 instead of J3Provider body line-height; container holds no direct text (0 changed pixels).",
        removalTrigger: "permanent",
        scale,
        part,
        property: "line-height",
        v138,
        kit,
      })),
    ),
    ...["paint", "editor"].map((part) => ({
      id: `a73-${part}-font-family`,
      ruling: A73_FONT_FAMILY,
      cause: "type token with CJK fallback; first face identical (0 changed pixels).",
      removalTrigger: "permanent",
      part,
      property: "font-family",
      v138: '"Hack Nerd Font", monospace',
      kit: V5_MONO,
    })),
    {
      id: "a80-editor-line-height-s0-8",
      ruling: "Analyst A80: keep v1.38's 20 px minimum painted rows at 0.8 text scale and align the transparent textarea caret via line-height max(20px, calc(1.538462rem * 0.8125))",
      cause: "A80: caret aligned with v1.38's painted rows (transparent input layer, 0 changed pixels).",
      removalTrigger: "permanent",
      scale: 0.8,
      part: "editor",
      property: "line-height",
      v138: "16px",
      kit: "20px",
    },
    {
      id: "a50-2-code-editor-syntax-pixels",
      kind: "named",
      ruling: "Analyst A50.2 + A50.3: syntax-coloured glyph pixels inside .j3-code-editor-paint wait for C6-01 (#296) to land @j3w1/ui/code Shiki registration",
      cause: "Syntax-coloured glyph pixels inside .j3-code-editor-paint wait for C6-01 (#296) to land @j3w1/ui/code Shiki registration; values, rects, gutter, and frames match (16 toolbar icon captures in hosted run 50656259371 are tracked separately under a78-code-editor-toolbar-button-label).",
      removalTrigger: 296,
      scope: { states: ["editable", "readonly"] },
      count: 200,
    },
    {
      id: "a78-code-editor-toolbar-button-label",
      kind: "named",
      ruling: "Analyst A78 (#430): J3Button omits v1.38's <span class=label> wrapper, causing sub-pixel icon edge diffs on the toolbar Find button and adjacent Copy icon until C1 lands #430",
      cause: "J3Button label span missing until #430: 16 toolbar captures in hosted run 50656259371 differ by sub-pixel icon edge anti-aliasing around the Find J3Button (15 readonly captures at dpr 1.25 s1.3 and dpr 1.5 s0.8/s1 with 21–26 pixels on the search icon circular edge, plus 1 editable capture at w412-dpr1-s1 with 4 pixels on the left edge of the copy icon at x=140 y=14..17); values and rects match.",
      removalTrigger: 430,
      scope: { states: ["editable", "readonly"], dprs: [1, 1.25, 1.5], scales: [0.8, 1, 1.3] },
      count: 16,
    },
  ],
};
