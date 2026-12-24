# @j3w1/ui 5.0.0-alpha.0 — J3Terminal

Theme 5.0.0-alpha.0 · Developer tools > Runtime

[Documentation](https://j3w1.github.io/theme/components/j3terminal/)

Display recorded command output with restrained severity colours.

## Example

```vue
<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const session: J3TerminalLine[] = [
  { prompt: { branch: "main ●2 ↑1" }, cmd: "ls -la" },
  { parts: [["drwxr-xr-x", "dim"], "  ", ["packages/", "hi"], "   ", ["lrwxrwxrwx", "dim"], "  latest -> v5.0.0   ", ["-rwxr-xr-x", "dim"], "  ", ["scripts/release.sh", "add"]] },
  { parts: [["-rw-r--r--", "dim"], "  j3w1-ui-5.0.0.tgz   ", ["-rw-r--r--", "dim"], "  package.json   ", ["README.md", "key"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "git status -sb && git diff packages/ui/src/tokens.css" },
  { parts: [["## main..origin/main [ahead 1]", "dim"]] },
  { parts: [" ", ["M", "warn"], " packages/ui/src/tokens.css"] },
  { parts: [" ", ["??", "dim"], " packages/ui/src/J3CopyButton.vue"] },
  { parts: [["@@ -18,2 +18,2 @@", "key"]] },
  { parts: [["-  --scrollbar-thumb: 6px;", "del"]] },
  { parts: [["+  --scrollbar-thumb: 4px;", "add"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "pnpm test --run" },
  { parts: [" ", ["✓", "ok"], " packages/ui/src/J3Checkbox.spec.ts ", ["(6 tests, 14 ms)", "dim"]] },
  { parts: [" ", ["○ packages/ui/src/J3DatePicker.spec.ts (1 skipped)", "skip"]] },
  { parts: [" ", ["× packages/ui/src/J3Button.spec.ts > keeps width while busy", "fail"]] },
  { parts: ["   ", ["AssertionError: expected 112 to equal 108", "del"]] },
  { parts: ["   ", ["at Object.<anonymous> (", "dim"], ["src/components/J3Button.vue:42:9", "link"], [")", "dim"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "pnpm build" },
  { parts: [["warning", "warn"], " css bundle approaching 55 KB gzip budget"] },
  { parts: [["error", "err"], "   banned element <select> found at ", ["docs/states.vue:19:5", "link"]] },
  { progress: 75, label: "Packing", detail: "1.4 s" },
  { blank: true },
  { parts: [["Package       Size (gz)  Status", "bold"]] },
  { parts: ["@j3w1/ui css    41.2 KB  ", ["✓ pass", "ok"]] },
  { parts: ["@j3w1/ui js     38.6 KB  ", ["✓ pass", "ok"]] },
  { parts: ["docs preview    ", ["https://example.org/docs", "link"]] },
  { blank: true },
  { parts: ["{", ["\"ts\"", "key"], ":", ["\"09:42:11\"", "str"], ",", ["\"level\"", "key"], ":", ["\"warning\"", "warn"], ",", ["\"code\"", "key"], ":", ["429", "num"], ",", ["\"retry\"", "key"], ":", ["true", "bool"], "}"] },
  { parts: ["Styles: ", ["bold", "bold"], "  ", ["dim", "dim"], "  ", ["italic", "italic"], "  ", ["underline", "underline"], "  ", ["inverse", "inverse"], "  ", ["selection #420f0c", "select"]] },
  { parts: [["[sudo] password for j3w1:", "dim"], " ", ["^C", "err"]] },
];
</script>

<template>
  <J3Terminal class="session" label="Realistic session" :lines="session" :height="460" cursor />
</template>

<style scoped>
.session {
  width: max-content;
  max-width: 100%;
  max-height: 54vh;
}
</style>
```

## Usage

This is a read-only transcript. Supply a label and separate the severity word from the rest of the line.

### Do and don't

- Do: Keep output aligned and use the terminal palette.
- Don't: Avoid replacing the prompt with a colour alone.

### On phones

Scroll the transcript inside its panel. The height follows the visible viewport.

### Anatomy

1. **Prompt** identifies input.
2. **Output** preserves spacing and terminal colour roles.

## States

- Running (3 px bar)
- Exit 0
- Exit 1

## Keyboard

Scrolls inside J3ScrollArea: when lines overflow height (default 240 px), the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Transcript lines add no tab stops of their own.

## Accessibility

Renders a read-only command session transcript inside J3ScrollArea on v5 canvas with a 1 px v5 track frame, 10 / 12 px padding, 12 px content end gutter and tabular 12 / 18 px mono lines (D-061 rem products). Supports plain strings, structured shell prompts (user, path, branch, $ sigil and command), inline ANSI and session tones drawn directly from approved v5 colour roles (no Shiki), determinate inline progress bars (120 x 6 px), blank spacer lines, 7 ch severity level columns with an 8 px end margin, and an optional trailing block cursor (hidden from assistive technology). When running is provided, draws a 3 px indeterminate progressbar inside the bottom edge with role progressbar and aria-label set to running; under prefers-reduced-motion or a provider with motion reduce, the bar becomes a static 100 % bar at 60 % opacity. The scrolling region is named by label (default "Terminal"). Selection follows the provider and defaults to on for content.

## Focus ring

- Its scroll area's viewport, when the terminal scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `readonly J3TerminalLine[]` | No | — | Lines to display. |
| `label` | `string` | No | `"Terminal"` | Visible or accessible name of the control. |
| `height` | `number` | No | `240` | Height of the visible area in pixels. |
| `cursor` | `boolean` | No | `false` | Show the insertion point at the prompt. |
| `running` | `string` | No | — | Name of the running command. When set, a moving progress line shows along the bottom edge. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { line: J3TerminalLine; index: number }` | Provide custom line content. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-sky`
- `--color-v5-syntax-number`
- `--color-v5-syntax-property`
- `--color-v5-syntax-string`
- `--color-v5-terminal-text`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-progress-slide`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-progress-height`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-8`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
