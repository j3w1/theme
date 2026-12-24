# @j3w1/ui 5.0.0-alpha.0 — J3AssetRow

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3assetrow/)

Display one account or instrument with a circular coin or initials, mini sparkline and value over change.

## Example

```vue
<script setup lang="ts">
import { J3AssetRow } from "@j3w1/ui";
</script>

<template>
  <J3AssetRow
    code="USD"
    name="US Dollar Reserve"
    subtitle="Alderstone Operating · USD"
    :amount="84240.5"
    currency="USD"
    :change-pct="1.84"
    :sparkline="[81200, 82100, 81950, 83100, 83800, 84240.5]"
    interactive
  />
</template>
```

## Usage

Keep the sparkline and tabular value right-aligned so rows scan cleanly in a watchlist or account list.

### On phones

The sparkline yields space to the account name and current amount.

## States

- Positive · interactive
- Negative · selected
- Initials fallback
- Loading

## Keyboard

When interactive is true (default), the row is one native button tab stop: Enter or Space activates it and emits select with { code, name, amount }, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only. When interactive is false or loading is true, the row adds no tab stop.

## Accessibility

Displays one account or market instrument in a four-column aligned grid: a fixed-pixel 32 px J3CurrencyCoin (or, when initials is set, a circular initials badge that is 32 px at the default text size and grows with text scaling, as its column does), wrapping account name and subtitle/code, an optional 68 x 22 px inline mini sparkline (hidden in containers at or below 550 px and on coarse pointers so values never crowd), and a right-aligned tabular J3Money figure over an optional unsigned directional change pill built on J3Status. Interactive rows expose aria-pressed reflecting selected, fill with color.v5.hover when selected or hovered under hover pointers, color.v5.on-hover / color.v5.on-press when hovered or pressed while selected (D-062), and color.v5.select when pressed. Respects usePrivacyMode masking through J3Money; loading renders an avatar J3Skeleton with aria-busy; forced-colors mode highlights selected rows in Highlight/HighlightText. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive asset row button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` |
| `name` | `string` | No | `"US Dollar Reserve"` |
| `subtitle` | `string` | No | — |
| `amount` | `number` | No | `0` |
| `currency` | `string` | No | `"USD"` |
| `changePct` | `number` | No | — |
| `sparkline` | `readonly number[]` | No | — |
| `initials` | `string` | No | — |
| `interactive` | `boolean` | No | `true` |
| `selected` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `payload: J3AssetRowSelectPayload` |

## Tokens

- `--color-v5-bright`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
