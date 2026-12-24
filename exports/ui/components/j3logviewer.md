# @j3w1/ui 5.0.0-alpha.0 — J3LogViewer

Theme 5.0.0-alpha.0 · Developer tools > Runtime

[Documentation](https://j3w1.github.io/theme/components/j3logviewer/)

Inspect a stream of timestamped events without mounting every line.

## Example

```vue
<script lang="ts">
import type { J3LogViewerItem } from "@j3w1/ui";

const levels = ["info", "ok", "warning", "error"] as const;
const events = ["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"];
export const logs: J3LogViewerItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  level: levels[index % 4],
  text: `19:01:${12 + index}  ${events[index % 4]}`,
}));
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { J3LogViewer, J3Segmented, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

const choice = ref<J3ChoiceValue>("All");
const follow = ref(true);
const visible = computed(() =>
  logs.filter(
    (entry) =>
      typeof entry === "string" ||
      choice.value === "All" ||
      entry.level === "error" ||
      (choice.value === "Warn+" && entry.level === "warning"),
  ),
);
</script>

<template>
  <J3Stack>
    <J3Segmented v-model="choice" :items="['All', 'Warn+', 'Error']" label="Severity" />
    <J3LogViewer v-model:follow="follow" :height="180" :items="visible" />
  </J3Stack>
</template>
```

## Usage

Filter the message text or follow the latest entries. Turning follow off keeps the current reading position.

### Do and don't

- Do: Pause follow-tail automatically when the user scrolls upward and offer one-click jump to bottom.
- Don't: Don’t auto-snap scroll back to the bottom while someone is copying an error line.

### On phones

Filter with the search keyboard. Only the visible log window mounts.

### Anatomy

1. **Rows** pair severity with a message.
2. **Filter** limits visible entries.
3. **Follow** keeps the latest entry in view.

## States

- Following tail
- Paused (scrolled up)

## Keyboard

Tab moves from the filter J3SearchField (and its clear × while a query is present) to the Follow tail J3Switch, then to the virtualized J3VirtualList viewport when rows overflow height (default 240 px). Inside the viewport, arrow keys, Page Up, Page Down, Home, End and Space scroll natively.

## Accessibility

Combines a J3SearchField filter bar and a Follow tail J3Switch above a virtualized J3VirtualList window named "Log" on v5 canvas in a 1 px v5 line frame. Each 26 px tabular-nums line renders its 1-based index in v5 muted, its 5 ch bold severity badge (WARN, ERR, OK, INFO) in approved v5 semantic roles, and message text with J3Match highlighting (or custom #line slot content). Turning Follow tail off or scrolling upward pauses tailing and preserves the current reading position without snapping back. Selection follows the provider and defaults to on for content.

## Focus ring

- The filter search input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Follow tail switch: 1 px solid v5 focus red, 2 px outside its edge.
- The log window viewport, when the list scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3LogViewerItem[]` | No | — | Ordered entries to display. |
| `height` | `number` | No | `240` | Height of the visible area in pixels. |
| `follow` | `boolean` | No | `false` | Parent value for follow. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `line` | `scope: { item: J3LogViewerItem; index: number }` | Provide custom line content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:follow` | `follow: boolean` | Write the new value to follow. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-sky`
- `--color-v5-terminal-text`
- `--color-v5-text`
- `--font-weight-bold`
- `--v5-size-gap`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
