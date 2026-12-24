# @j3w1/ui 5.0.0-alpha.0 — J3Diagnostics

Theme 5.0.0-alpha.0 · Developer tools > Runtime

[Documentation](https://j3w1.github.io/theme/components/j3diagnostics/)

Collect actionable issues and jump to a location when selected.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Diagnostics, type J3DiagnosticItem } from "@j3w1/ui";

const items: J3DiagnosticItem[] = [
  { state: "error", message: "Replace the native select.", file: "states.vue", line: 19 },
  { state: "warning", message: "Check the stylesheet budget.", file: "styles.css", line: 1 },
  { state: "info", message: "Inspect the keyboard path.", file: "menu.vue", line: 8 },
];
const last = ref("");
</script>

<template>
  <J3Diagnostics
    class="problems"
    :items="items"
    selectable
    @select="(item) => { last = `${item.file} · ${item.line}`; }"
  />
  <small v-if="last" role="status">{{ last }}</small>
</template>

<style scoped>
.problems {
  width: 100%;
}
</style>
```

## Usage

Include a filename and line number. The list announces an empty result when checks have no findings.

### Do and don't

- Do: Show file, line and column in tabular numerals and jump straight to the source line on Enter.
- Don't: Don’t colour-code diagnostics without glyphs or wrap rows into multi-line paragraphs.

### On phones

The message wraps beside its location. Tap the row to select the issue.

### Anatomy

1. **Severity** pairs a symbol with a label.
2. **Location** links a finding to its source.

## States

- Error row
- Warning row
- Clean (0 problems)

## Keyboard

Each diagnostic row is a native button inside a role listitem wrapper in document order. Tab moves between rows and Enter or Space emits select with the row's diagnostic item. A clean list (0 problems) adds no tab stop.

## Accessibility

Renders a section on v5 canvas in a 1 px v5 line frame (up to 420 px) with a Problems header showing exact error and warning counts. Each listitem wraps a native button (preserving button role and severity in its accessible name) using a 16 px / 1fr / bounded location grid with a hidden severity glyph (× in money-out, ! in gold, i in sky), a message in v5 rose that turns heading on keyboard focus (with bold gold warning prefix on warnings), and a wrapping tabular-nums file:line[:column] location in v5 subtle. When items is empty, renders a polite status region (role status, aria-live polite) with a money-in ✓ glyph and "0 problems". Selection follows the provider and defaults to on for content.

## Focus ring

- Each diagnostic row button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DiagnosticItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3DiagnosticItem; index: number }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3DiagnosticItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-sky`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
