# @j3w1/ui 5.0.0-alpha.0 — J3CodeEditor

Theme 5.0.0-alpha.0 · Developer tools > Code

[Documentation](https://j3w1.github.io/theme/components/j3codeeditor/)

Edit a small source file while keeping search and copy nearby.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3CodeEditor, J3Stack, J3Tabs, type J3ChoiceValue, type J3CodeEditorMarkers } from "@j3w1/ui";

const file = ref<J3ChoiceValue>("clamp.ts");
const source = ref([
  "export function clamp(n: number, lo: number, hi: number) {",
  "  const val = Math.min(hi, Math.max(lo, n))",
  "  if (Number.isNaN(val)) return lo  // warning + other find match",
  "  return unknownSym  // error squiggle + gutter mark",
  "  // info hint · indent guide · whitespace",
  "}",
].join("\n"));
const styles = ref(":root {\n  --canvas: #000000;\n  --text: #f4eeee;\n}");

const markers: J3CodeEditorMarkers = {
  3: "warning",
  4: "error",
  5: "info",
};
</script>

<template>
  <J3Stack :gap="12">
    <J3Tabs v-model="file" label="Open files" :items="['clamp.ts', 'tokens.css']" />
    <J3CodeEditor
      v-if="file === 'clamp.ts'"
      v-model="source"
      label="clamp.ts"
      :rows="9"
      :active-line="2"
      :markers="markers"
    />
    <J3CodeEditor v-else v-model="styles" label="tokens.css" :rows="7" />
  </J3Stack>
</template>
```

## Usage

Use Find to step through matches. Control or Command plus S emits save with the current source. The parent handles persistence.

### Do and don't

- Do: Pair J3CodeEditor with J3EditorSearch and J3Diagnostics for complete code workflows.
- Don't: Don’t inject light editor themes or dim grey comments below 4.50:1 contrast.

### On phones

Lines stay whole. Swipe sideways for long ones and scroll down for longer files.

### Anatomy

1. **Gutter** carries line numbers and markers.
2. **Editor** preserves indentation.
3. **Find** moves the selection between matches.

## States

- Editable (#000)
- Read-only

## Keyboard

Tab moves through toolbar actions (any toolbar slot controls, Find, Copy source), the scrolling viewport when lines overflow, and the editable textarea. Pressing Find toggles the inline J3EditorSearch bar and moves focus to the Find input; entering a query, toggling modes, or pressing Enter / Shift+Enter selects the current match in the textarea and scrolls the outer J3ScrollArea to reveal offscreen hits while keeping focus in Find, and Escape or Close closes the bar and restores focus to the textarea (or the Find button when disabled). Control or Command plus S inside the textarea prevents browser save and emits save with the current source string.

## Accessibility

Pairs an aria-hidden painted code overlay with a native spellcheck-off textarea inside J3ScrollArea named by label (default "Source"). Uses approved v5 roles on true-black canvas with a 1 px v5 edge border that turns v5 active red on focus (no outline, no resize grip), tabular 12 / 20 px mono rows (D-061 rem products with Analyst A80 20 px floor on textarea and wrapped paint lines so caret and overlay align across text scales), active-line lift on v5 hover, 36 px gutter line numbers with severity markers (× error in danger, ! warning in gold, i info in sky, ▾ block-open fold mark) paired with wavy or dotted line underlines, and quiet leading-space indent guides in v5 line colour. Inline search supports full-Unicode literal matching and native JS regular expressions without the u flag (matching v1.38, guarded against runaway backtracking, time, and match-count limits so incomplete runs disable Replace All); replacements preserve untouched CRLF line endings while direct typing/pasting emits the native textarea's LF-normalised value. Read-only mode shows the Read-only lock tag, keeps syntax colours and copy, and passes readonly to the embedded search bar so replace actions are disabled; disabled mode fades the editor view to 38 % with the disabled border and not-allowed cursor. Syntax highlighting loads lazily through the @j3w1/ui/code registry without bundling Shiki into the main entry, rendering plain text immediately on SSR and fallback. Selection defaults to on for editor content while toolbar chrome stays non-selectable.

## Focus ring

- The Copy source button in the toolbar: J3Button's ring.
- Its scroll area's viewport, when the source scrolls (tabindex 0): J3ScrollArea's ring.
- The editable source textarea: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Find toggle button in the toolbar: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `language` | `string` | No | — | Syntax grammar, loaded when needed. Omitted, the text stays plain. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `rows` | `number` | No | `8` | Rows of content to show. |
| `markers` | `J3CodeEditorMarkers` | No | — | Gutter marks and underlines by line number, starting at 1: error, warning or info. |
| `activeLine` | `number` | No | — | Line to highlight in the editor. |
| `wrap` | `boolean` | No | `false` | Continue long lines on the next row. Off by default: lines stay whole and scroll sideways. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `toolbar` | — | Provide custom toolbar content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `save` | `value: string` | Fires when the user requests save. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-sky`
- `--color-v5-subtle`
- `--color-v5-syntax-bracket`
- `--color-v5-syntax-comment`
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
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
