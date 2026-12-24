# @j3w1/ui 5.0.0-alpha.0 — J3StatList

Theme 5.0.0-alpha.0 · Data display > Values

[Documentation](https://j3w1.github.io/theme/components/j3statlist/)

Show a vertical list of key-value figures with inset dividers between groups only.

## Example

```vue
<script setup lang="ts">
import { J3StatList, type J3StatListItem } from "@j3w1/ui";

const items: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];
</script>

<template>
  <J3StatList title="Treasury snapshot" :items="items" />
</template>
```

## Usage

Keep labels on the left and tabular values right-aligned. Set group names to place hairlines only between distinct sections.

### Do and don't

- Do: Keep labels on the left and tabular values right-aligned. Set group names to place hairlines only between distinct sections.
- Don't: Keep the current state and keyboard focus visible.

### On phones

Long labels wrap while the numeric column remains aligned.

### Anatomy

Labels and values share a baseline. A thin line separates groups.

## States

- Grouped figures
- Loading
- Empty

## Keyboard

The stat list adds no tab stop.

## Accessibility

Renders a framed section on v5 canvas with a 1 px v5 control border, container-type inline-size, an optional level-2 heading underlined by a one-device-pixel v5 title line (D-058), and a role list of role listitem key-value rows. Consecutive items whose group changes receive an inset 1 px top divider in v5 data-rule (D-073) rather than rules between every row. Rows with money true or a numeric amount render J3Money at size row; plain values format numbers with tabular figures and optional in, out or warn tone classes. Long labels and right-aligned values wrap cleanly at 412 px and 200 % text scale without horizontal overflow. loading sets aria-busy true and renders a three-line J3Skeleton inside the card; an empty items array renders the centred finance empty block with a 1 px v5 data-rule hairline, neutral 0 figure, title and caption. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3StatListItem[]` | No | — | Ordered entries to display. |
| `title` | `string` | No | — | Heading for the content. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-title-line`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-h2`
- `--v5-type-leading-heading`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
