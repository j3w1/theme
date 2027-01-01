# @j3w1/ui 5.7.0 — J3VersionSwitch

Theme 5.7.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3versionswitch/)

Choose a documentation release from a compact menu.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3VersionSwitch, type J3VersionOptionObject } from "@j3w1/ui/docs";

const releases = [
  { id: "current", short: "2.3", label: "2.3 · current" },
  { id: "previous", short: "2.2", label: "2.2 · archive" },
];

const selectedId = ref("current");
const current = computed(() => releases.find((r) => r.id === selectedId.value)?.short ?? "2.3");
const options = computed(() =>
  releases.map((r) => ({ id: r.id, label: r.label, checked: r.id === selectedId.value })),
);

function onSelect(option: J3VersionOptionObject): void {
  if (option.id) selectedId.value = option.id;
}
</script>

<template>
  <J3VersionSwitch class="version" :label="current" :options="options" @select="onSelect" />
</template>

<style scoped>
.version {
  justify-self: start;
}
</style>
```

## Usage

Show the current version in the trigger and label archived releases.

### Do and don't

- Do: Show the current version in the trigger and label archived releases.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

Choose another release from the bottom sheet.

### Anatomy

The trigger names the release. Each menu entry identifies an available destination.

## States

- Archive

## Keyboard

Tab reaches the version trigger button. Enter, Space, ArrowDown or ArrowUp opens the J3Menu popover (or bottom sheet on coarse pointers), Arrow keys move across releases, Enter or Space selects a release, and Escape closes the menu and restores focus to the trigger. The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge and menu items draw J3Menu's 1 px inset ring, on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps J3Menu in a compact version-chip shell (min-height 18 px, 0 6 px padding, 1 px v5 line frame, v5 bright caption text; inside J3AppBar the shell has no frame, minimum height or padding, and the button is the only border) showing the active release label (falling back to "Version" when label is omitted so the trigger always has an accessible name) and listing available releases with optional id, href, disabled and checked flags. Unsafe href schemes, network-path URLs and raw C0/C1 control characters are stripped at the wrapper boundary before menu rendering or option-slot exposure, and checked releases append visually hidden " (current version)" text so current-release state is exposed independently of label text. select emits the normalized release option with its preserved id; open supports controlled v-model:open or uncontrolled state. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The version switch trigger button (opens J3Menu): J3Button's ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Active release. |
| `options` | `readonly J3VersionOption[]` | No | — | Menu entries with release labels and ids. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `option` | `scope: { option: J3VersionOptionObject; disabled: boolean }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `option: J3VersionOptionObject` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-bright`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-6`
- `--v5-type-font-caption`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
