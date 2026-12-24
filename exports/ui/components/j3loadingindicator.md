# @j3w1/ui 5.0.0-alpha.0 — J3LoadingIndicator

Theme 5.0.0-alpha.0 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3loadingindicator/)

Explain a short wait when a percentage would be misleading.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator, J3Progress, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Cluster style="gap: 12px 24px">
      <J3LoadingIndicator size="sm" label="Inline 12 px (buttons & trees)" />
      <J3LoadingIndicator label="Checking status" />
      <J3LoadingIndicator size="lg" label="Block 24 px" />
    </J3Cluster>
    <!-- When the share done is known, J3Progress says more than a spinner. -->
    <J3Progress caption="Determinate (3 px solid red · round ends)" label="Preparing files" :value="68" />
    <J3Progress caption="Indeterminate (30% solid red · 1.1 s per loop)" label="Loading" />
  </J3Stack>
</template>
```

## Usage

Name the operation and replace the indicator with the result. Reduced motion leaves a static arc.

### Do and don't

- Do: Use a compact arc beside the task name.
- Don't: Avoid a second loading message.

### On phones

The compact indicator keeps its text label and honours reduced motion.

### Anatomy

1. **Arc** rotates while work is pending.
2. **Accessible label** names the task.

## States

- 12 px inline
- 16 px default
- 24 px block

## Keyboard

The indicator adds no tab stop.

## Accessibility

Exposes role status with a decorative spinning ring (aria-hidden) and a visible text label (default "Loading"); pass an empty string for icon-only placement inside a busy toast or control that supplies its own name. The ring draws a solid color.v5.accent top arc on color.v5.track sides, turning once every v5.motion-busy-turn (650 ms), at 16 px (default md), 12 px inline (sm, 1.5 px stroke) or 24 px block (lg), paired with v5.type.font-ui (11.5 px) text on 1.5 leading in v5 text rose with an 8 px gap. Under prefers-reduced-motion or a provider with motion reduce the ring stops turning and stays static. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Loading"` | Visible or accessible name of the control. |
| `size` | `"sm" \| "md" \| "lg"` | No | `"md"` | Size variant or display dimension. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-accent`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-busy-turn`
- `--v5-size-gap`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
