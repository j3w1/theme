# @j3w1/ui 5.8.1 — J3Skeleton

Theme 5.8.1 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3skeleton/)

Reserve space for content while its first data arrives.

## Example

```vue
<script setup lang="ts">
import { J3Skeleton, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Text kind="small" text="Text lines (10 px pill · mixed widths 100 / 92 / 78 / 64 / 40%)" />
    <J3Skeleton :lines="5" label="Loading release notes" />
    <J3Text kind="small" text="Card with round avatar" />
    <J3Skeleton avatar label="Loading author card" />
    <J3Text kind="small" text="Table rows" />
    <J3Skeleton :lines="4" label="Loading table rows" />
  </J3Stack>
</template>
```

## Usage

Vary line lengths to match the eventual rows. Use a named loading region and remove it when the result is ready.

### Do and don't

- Do: Match skeleton height closely to the real loaded layout to avoid cumulative layout shift.
- Don't: Don’t stack a spinner on top of a skeleton in the same panel.

### On phones

Placeholder lines scale with the container. Reduced motion keeps them still.

### Anatomy

1. **Placeholders** reserve the space of the incoming content.
2. **Motion** stops when reduced motion is active.

## States

- Text lines
- Avatar + pill

## Keyboard

The placeholder adds no tab stop.

## Accessibility

Exposes role status with aria-label (default "Loading") to name the loading region while reserving the height of upcoming content. Draws 10 px pill lines in repeating widths (86 %, 100 %, 67 %, 73 %) separated by 7 px gaps, and an optional 28 px circular avatar placeholder hidden from assistive technology with an 8 px gap. Uses color.v5.skeleton (#160b0b) as the base with one synchronized color.v5.track (#241414) sweep band locked to the block's inline-size container over a 2 s linear cycle (1.6 s sweep from 0 % to 80 %, then 0.4 s rest); under prefers-reduced-motion or a provider with motion reduce the sweep stops and leaves a static base. Empty data is never shown as a skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lines` | `number` | No | `3` | Lines to display. |
| `avatar` | `boolean` | No | `false` | Profile image or avatar placeholder. |
| `label` | `string` | No | `"Loading"` | Visible or accessible name of the control. |
| `loading` | `boolean` | No | — | Show a loading state until content is available. |
| `latch` | `boolean` | No | `false` | — |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { refreshing: boolean }` | Main content supplied by the caller. |

## Tokens

- `--color-v5-skeleton`
- `--color-v5-track`
- `--v5-size-gap`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
