# @j3w1/ui 5.0.0-alpha.0 — J3Disclosure

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3disclosure/)

Reveal secondary details in a full-width row or a compact summary line.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Disclosure, J3Provider, J3Text } from "@j3w1/ui";

const visible = ref(true);
</script>

<template>
  <J3Provider>
    <J3Disclosure v-model:open="visible" label="Shipment details">
      <J3Text text="18 labels · 2 cartons" />
    </J3Disclosure>
  </J3Provider>
</template>
```

## Usage

Enter and Space toggle the row. Use variant="summary" with summaryItems for compact "Included: … and N more" lists.

### Do and don't

- Do: Use a summary that makes sense while collapsed.
- Don't: Avoid hiding a required input or an error.

### On phones

Tap the whole summary to open the indented details.

### Anatomy

1. **Summary** names the details.
2. **Chevron** turns down when the row opens.

## States

- Closed
- Open
- Disabled (38%)

## Keyboard

The disclosure trigger is a native button tab stop. Enter and Space toggle the expanded state and emit update:open. Disabled disclosures cannot be focused or toggled.

## Accessibility

Renders a native button with aria-expanded true or false (and aria-controls pointing to the expanded body) above a conditionally rendered content body. The default full-width row draws a bold 13 px / 1.4 v5 heading trigger with 6 x 12 px padding, a trailing 16 px v5 rose chevron (›) that rotates 90 deg when open, v5 selected hover fill on hover-capable pointers, and an indented 11.5 px / 1.6 v5 rose reading body bounded by the reading measure. Setting variant="summary" or passing summaryItems switches to the compact summary form with a leading 14 px v5 rose chevron, 12 px / 1.4 v5 rose trigger (lifting to v5 heading on v5 selected under hover) formatted as "<summaryPrefix>: <first items> and N more", and a 12 px v5 subtle indented body listing all items unless the default slot overrides it. Disabled disclosures dim to 38 % with cursor not-allowed and no hover lift. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the trigger (Highlight under forced colours), never after a mouse press. Reduced motion disables chevron and background transitions. Selection follows the provider and defaults to on for content.

## Focus ring

- The disclosure trigger button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"default" \| "summary"` | No | `"default"` | Choose a visual treatment. |
| `summaryPrefix` | `string` | No | `"Included"` | Text introducing the summary. |
| `summaryItems` | `readonly string[]` | No | — | Entries included in the collapsed summary. |
| `previewCount` | `number` | No | `3` | Number of entries shown before expansion. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `summary` | — | Summary displayed before the details. |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-subtle`
- `--color-v5-text`
- `--measure`
- `--radius-none`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-leading-ui`
- `--v5-type-measure`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
