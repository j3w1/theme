# @j3w1/ui 5.0.0-alpha.0 — J3Skeleton

Theme 5.0.0-alpha.0 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3skeleton/)

Reserve space for content while its first data arrives.

## Example

```vue
<script setup lang="ts">
import { J3Skeleton, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <small>Text lines (10 px pill · mixed widths 100 / 92 / 78 / 64 / 40%)</small>
    <J3Skeleton :lines="5" label="Loading release notes" />
    <small>Card with round avatar</small>
    <J3Skeleton avatar label="Loading author card" />
    <small>Table rows</small>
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

## States

- Text lines
- Avatar + pill

## Keyboard

The placeholder adds no tab stop.

## Accessibility

Exposes role status with aria-label (default "Loading") to name the loading region while reserving the height of upcoming content. Draws 10 px pill lines in v1.38's repeating widths (86 %, 100 %, 67 %, 73 %) separated by 7 px gaps, and an optional 28 px circular avatar placeholder hidden from assistive technology with an 8 px gap. Uses color.v5.skeleton (#160b0b, D-057) as the base with one synchronized color.v5.track (#241414) sweep band locked to the block's inline-size container over a 2 s linear cycle (1.6 s sweep from 0 % to 80 %, then 0.4 s rest); under prefers-reduced-motion or a provider with motion reduce the sweep stops and leaves a static base. Empty data is never shown as a skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `lines` | `number` | No | `3` |
| `avatar` | `boolean` | No | `false` |
| `label` | `string` | No | `"Loading"` |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-skeleton`
- `--color-v5-track`
- `--v5-size-gap`

## Related

- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
