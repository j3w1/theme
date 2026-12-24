# @j3w1/ui 5.0.0-alpha.0 — J3EditorSearch

Theme 5.0.0-alpha.0 · Developer tools > Code

[Documentation](https://j3w1.github.io/theme/components/j3editorsearch/)

Move between matches without replacing the current document.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3EditorSearch, J3Stack, type J3EditorSearchMode } from "@j3w1/ui";

const query = ref("radius");
const replacement = ref("border-radius");
const replaceOpen = ref(true);
const modes = ref<J3EditorSearchMode[]>(["Aa"]);
const index = ref(2);
const count = 12;

function step(delta: number): void {
  index.value = (index.value + count + delta) % count;
}
</script>

<template>
  <J3Stack class="bars">
    <strong>Find</strong>
    <J3EditorSearch
      v-model="query"
      :count="query ? count : 0"
      :index="index"
      :modes="modes"
      @options="modes = $event"
      @next="step(1)"
      @previous="step(-1)"
      @close="query = ''"
    />
    <strong>Replace</strong>
    <J3EditorSearch
      v-model="query"
      v-model:replace-text="replacement"
      v-model:replace-open="replaceOpen"
      :count="query ? count : 0"
      :index="index"
      :modes="modes"
      @options="modes = $event"
      @next="step(1)"
      @previous="step(-1)"
      @close="query = ''"
    />
  </J3Stack>
</template>

<style scoped>
/* The column may shrink, so a bar wraps inside its frame on phones. */
.bars {
  grid-template-columns: minmax(0, 1fr);
}

strong {
  color: var(--color-v5-rose);
  font-size: calc(0.884615rem * 0.8125);
}

strong:not(:first-child) {
  margin-top: 8px;
}
</style>
```

## Usage

Enter advances and Shift with Enter moves back. The parent supplies the match count and zero-based position.

### Do and don't

- Do: Keep the active match visible as the reader moves through results.
- Don't: Avoid shifting line numbers when the search panel opens.

### On phones

Match and replace actions wrap below the query when the row is full.

### Anatomy

1. **Query** matches text in the editor.
2. **Counter** identifies the current match.
3. **Arrows** step through the results.

## States

- Matches found
- Zero matches

## Keyboard

Tab moves through the Replace disclosure toggle, the Find input, the Aa / ab / .* mode toggle buttons, Previous match, Next match, Close search, and when expanded the Replace input, Replace and All buttons. Inside the Find input, Enter emits next, Shift+Enter emits previous, and Escape stops propagation and emits close. Inside the Replace input, Enter emits replace when matches exist and readonly is false, and Escape emits close.

## Accessibility

Compact find-and-replace bar on v5 canvas with a 1 px v5 tool-frame border (D-075), 3 px padding and a flush 32 x 30 px inline-end close button (30 px height with 32 px minimum width; 40 px end inset on coarse pointers). The disclosure button exposes aria-expanded and links to the expanded replace row with aria-controls (useId). The Find and Replace J3TextField inputs keep visually hidden labels for screen readers; when a non-empty query completes with zero matches, the Find box border turns v5 active red and the polite live match counter announces "No results" in bold danger text instead of "X of Y". When incomplete is true (the regex safety guard tripped on runaway backtracking, time, or match-count limits), the counter announces "Search limit reached" at zero matches or "X of Y+" when partial matches exist without the danger zero-results frame. Mode buttons expose aria-pressed and adopt the D-062 pressed toggle fill (v5 select, v5 on-hover, v5 on-press) with bold heading text. Previous and Next disable cleanly when count is zero; Replace disables when count is zero or readonly is true (making the Replace input read-only), and All also disables whenever incomplete is true so partial searches never perform an unintended global replace. Selection defaults to off for bar chrome while the inputs remain selectable.

## Focus ring

- The Find input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Match case option button: J3Button's ring.
- The Whole words option button: J3Button's ring.
- The Regular expression option button: J3Button's ring.
- The Previous match button: J3Button's ring.
- The Next match button: J3Button's ring.
- The Close search button: J3Button's ring.
- The Replace input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Replace button: J3Button's ring.
- The Replace all button: J3Button's ring.
- The Replace disclosure toggle: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `count` | `number` | No | `0` | Number of associated items. |
| `index` | `number` | No | `0` | Zero-based position in the collection. |
| `replaceText` | `string` | No | — | Parent value for replaceText. |
| `replaceOpen` | `boolean` | No | `false` | Parent value for replaceOpen. |
| `modes` | `readonly J3EditorSearchMode[]` | No | — | Active search options. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `incomplete` | `boolean` | No | `false` | Say that the search stopped early, so a zero count does not read as no results. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:replaceText` | `value: string` | Write the new value to replaceText. |
| `update:replaceOpen` | `open: boolean` | Write the new value to replaceOpen. |
| `next` | — | Fires when the user requests next. |
| `previous` | — | Fires when the user requests previous. |
| `close` | — | Fires when the user requests close. |
| `options` | `modes: J3EditorSearchMode[]` | Emits the enabled case, word and expression modes. |
| `replace` | `text: string` | Fires when the user requests replace. |
| `replace-all` | `text: string` | Fires when the user requests replace all. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-money-out`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-tool-frame`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
