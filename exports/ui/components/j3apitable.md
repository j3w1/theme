# @j3w1/ui 5.0.0-alpha.0 — J3ApiTable

Theme 5.0.0-alpha.0 · Docs kit > Page content

[Documentation](https://j3w1.github.io/theme/components/j3apitable/)

Describe properties, defaults and emitted events.

## Example

```vue
<script setup lang="ts">
import { J3ApiTable, type J3ApiTableRow } from "@j3w1/ui/docs";

const rows: readonly J3ApiTableRow[] = [
  ["reference", "string", "Public shipment reference."],
  ["includeStops", "boolean · true", "Include scheduled stops."],
  ["@refresh", "event", "Request the latest estimate."],
];
</script>

<template>
  <J3ApiTable name="Shipment" :rows="rows" />
</template>
```

## Usage

List each public option once and explain what its value controls.

### Do and don't

- Do: List each public option once and explain what its value controls.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

Read stacked name, type and description fields on narrow screens.

### Anatomy

Each row aligns the public name, type and description. The header repeats that order.

## States

- One event

## Keyboard

When rows overflow horizontally, the enclosing J3ScrollArea viewport is one tab stop (1 px solid v5 focus ring 3 px inside its edge) with arrow-key horizontal scrolling. Descriptions are plain text, so the rows add no other tab stop.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps an ARIA role="table" (named "<name> API" or "<name>" when contract is true) inside a horizontal J3ScrollArea. Desktop layouts use a 3-column subgrid (the name and type columns fit their content, the description takes the rest and at least 24ch) with one-device-pixel v5 header-separator column rules, zebra striping (v5 zebra on even rows), sticky framed code names (inline tint on odd rows, or canvas on touch; zebra on even rows), a v5 muted type/default column, and plain-text J3Prose descriptions in v5 rose; below 600 px the column header hides and each row stacks into a wrapping flex card with zero horizontal overflow. Selection follows the provider and defaults to on for content.

## Focus ring

- Its horizontal scroll area viewport, when the table scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | No | — | Public component name. |
| `rows` | `readonly J3ApiTableRow[]` | No | — | Rows of name, type and description. |
| `contract` | `boolean` | No | `false` | Use a contract heading without a default value. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-header-separator`
- `--color-v5-inline-frame`
- `--color-v5-inline-tint`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-zebra`
- `--hair`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-inline`
- `--v5-type-font-reading`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
