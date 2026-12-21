# @j3w1/ui 5.0.0-alpha.0 — J3VersionSwitch

Theme 5.0.0-alpha.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3versionswitch/)

Choose a documentation release from a compact menu.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3VersionSwitch, type J3VersionOptionObject } from "@j3w1/ui/docs";

const current = ref("5.0.0");
const options = [
  { id: "current", label: "5.0.0 · current", checked: true },
  { id: "previous", label: "4.0.0 · archive" },
];

function onSelect(option: J3VersionOptionObject): void {
  current.value = option.id ?? option.label;
}
</script>

<template>
  <J3VersionSwitch :label="current" :options="options" @select="onSelect" />
</template>
```

## Usage

Show the current version in the trigger and label archived releases.

### On phones

Choose another release from the bottom sheet.

## States

- Archive

## Keyboard

Tab reaches the version trigger button. Enter, Space, ArrowDown or ArrowUp opens the J3Menu popover (or bottom sheet on coarse pointers), Arrow keys move across releases, Enter or Space selects a release, and Escape closes the menu and restores focus to the trigger. The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge and menu items draw J3Menu's 1 px inset ring, on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps J3Menu in a compact version-chip shell (min-height 18 px, 0 6 px padding, 1 px v5 line frame, v5 bright caption text) showing the active release label and listing available releases with optional id, href, disabled and checked flags. Unsafe href schemes are refused by J3Menu. select emits the normalized release option with its preserved id; open supports controlled v-model:open or uncontrolled state. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The version switch trigger button (opens J3Menu): J3Button's ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3VersionOption[]` | No | — |
| `open` | `boolean` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `option` | `scope: { option: J3VersionOptionObject; disabled: boolean }` |

| Event | Payload |
| --- | --- |
| `select` | `option: J3VersionOptionObject` |
| `update:open` | `open: boolean` |

## Tokens

- `--color-v5-bright`
- `--color-v5-line`
- `--color-v5-structure`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-6`
- `--v5-type-font-caption`

## Related

- J3DocsLayout
- J3DocsOutline
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
