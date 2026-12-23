# @j3w1/ui 5.0.0-alpha.0 — J3QuickActions

Theme 5.0.0-alpha.0 · Finance > Amounts

[Documentation](https://j3w1.github.io/theme/components/j3quickactions/)

Place three or four circular finance actions with short labels under them, pinned to the bottom on phones.

## Example

```vue
<script setup lang="ts">
import { J3QuickActions } from "@j3w1/ui";
</script>

<template>
  <J3QuickActions sticky-mobile />
</template>
```

## Usage

Use circular 1:1 icons with one-word verbs. Set stickyMobile when the actions belong to a mobile treasury screen.

### On phones

Sticky actions stay above the keyboard and the device safe area.

## States

- Default row
- Disabled (38%)

## Keyboard

Tab moves through each enabled circular action button in source order; Enter activates on press and Space on release, emitting select with the action item. Disabled buttons (via group disabled or per-item disabled) are skipped. Each enabled button draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

## Accessibility

Renders a role group container named by label (default "Quick actions") centred within 440 px with space-evenly wrapping layout and 8 px gaps. Each item renders a tertiary J3Button (52 px minimum width, 4 px padding and gap, display grid with display contents on the inner label wrapper) pairing a decorative 32 px circular 1:1 finance icon (finIcon in v5 money-in, money-out, text or status-warn tone with 1 px 60 % ring and 10 % canvas tint) above a short one-word verb label. Defaults to four finance actions (Add, Send, Convert, Request) and supports custom items with independent disabled states and primary inflow emphasis. Setting stickyMobile pins the row to the bottom on narrow viewports (480 px and below, on v5 canvas with a 1 px v5 line top border and safe-area bottom padding) and coarse-pointer screens. Selection follows the provider and defaults to off for chrome.

## Focus ring

- Each enabled circular action button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3QuickActionItem[]` | No | — |
| `stickyMobile` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `label` | `string` | No | `"Quick actions"` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3QuickActionItem` |

## Tokens

- `--color-v5-canvas`
- `--color-v5-line`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
