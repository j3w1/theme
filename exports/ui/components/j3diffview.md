# @j3w1/ui 5.0.0-alpha.0 — J3DiffView

Theme 5.0.0-alpha.0 · Developer tools > Code

[Documentation](https://j3w1.github.io/theme/components/j3diffview/)

Make additions, removals and changes distinguishable on a black canvas.

## Example

```vue
<script setup lang="ts">
import { J3DiffView, type J3DiffLine } from "@j3w1/ui";

const lines: J3DiffLine[] = [
  { kind: "context", line: 12, text: "--tab-height: 24px;" },
  { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
  { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
  { kind: "remove", line: 14, text: "--scrollbar-zone: 12px;", mark: "12px" },
  { kind: "add", line: 14, text: "--scrollbar-zone: 16px;", mark: "16px" },
];
</script>

<template>
  <J3DiffView language="css" :lines="lines" split />
</template>
```

## Usage

The left marker and line sign carry meaning alongside colour. Keep line numbers stable when hiding context.

### Do and don't

- Do: Highlight changed words within each edited line.
- Don't: Keep the signs that distinguish additions from removals.

### On phones

The comparison stacks on narrow screens and preserves the line markers.

### Anatomy

1. **Line** numbers identify the source positions.
2. **Signs distinguish** additions and deletions.
3. **Tints** highlight the changed text.

## States

- Added (#0f2a17)
- Removed (#3a1110)
- Changed (#2a2210)

## Keyboard

Scrolls inside J3ScrollArea: when lines overflow, the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.

## Accessibility

Renders unified or side-by-side Before and After diffs on v5 canvas in a 1 px v5 track frame with tabular 12 / 20 px mono rows (rem sizes). Each row shows its gutter line number in 11 px v5 muted separated by a 1 px v5 line border, a bold sign (+ for added, − for removed, ~ for changed, space for context) so state never relies on colour alone, and the line text (highlighting line.mark inside a mark element on v5 diff-word-add or v5 diff-word-remove with v5 heading text). Added rows use v5 diff-add fill and v5 green text, removed rows use v5 diff-remove fill and v5 diff-remove-text, and changed rows use v5 diff-change fill and v5 bright text. Split mode lays out Before and After sections in two columns separated by 12 px and collapses to one column at 540 px or narrower. Syntax highlighting is loaded lazily through @j3w1/ui/code when language is set (never bundling Shiki into the main entry); server renders and environments without the optional highlighter render plain text immediately with word marks preserved. The scrolling region is named by label (default "Difference"). Selection follows the provider and defaults to on for content.

## Focus ring

- Its scroll area's viewport, when the diff scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `readonly J3DiffLine[]` | No | — | Lines to display. |
| `label` | `string` | No | `"Difference"` | Visible or accessible name of the control. |
| `language` | `string` | No | — | Syntax grammar, loaded when needed. Omitted, the lines stay plain. A line can set its own. |
| `split` | `boolean` | No | `false` | Show separate before and after columns with numbered rows. Narrow layouts stack the panes. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { line: J3DiffLine }` | Provide custom line content. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-diff-add`
- `--color-v5-diff-change`
- `--color-v5-diff-remove`
- `--color-v5-diff-remove-text`
- `--color-v5-diff-word-add`
- `--color-v5-diff-word-remove`
- `--color-v5-ember`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-sky`
- `--color-v5-subtle`
- `--color-v5-syntax-function`
- `--color-v5-syntax-keyword`
- `--color-v5-syntax-number`
- `--color-v5-syntax-operator`
- `--color-v5-syntax-plain`
- `--color-v5-syntax-property`
- `--color-v5-syntax-punctuation`
- `--color-v5-syntax-string`
- `--color-v5-syntax-tag`
- `--color-v5-syntax-type`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
