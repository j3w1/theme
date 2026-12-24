# @j3w1/ui 5.0.0-alpha.0 — J3Progress

Theme 5.0.0-alpha.0 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3progress/)

Show a measured fraction or an indeterminate wait in a thin track.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Progress, J3RouteProgress, J3Stack, J3Switch } from "@j3w1/ui";

const routing = ref(false);
</script>

<template>
  <J3Stack>
    <J3Progress caption="Packing @j3w1/ui tarball (3 px solid red · 100 ms)" label="Packing release" :value="68" />
    <J3Progress caption="Complete" :value="100" />
    <!-- Without a value the bar slides until the work ends. -->
    <J3Progress caption="Indeterminate (30% solid red segment · 1.1 s per loop)" label="Working" />
    <J3Progress caption="Route progress bar (2 px solid #f73f35)" label="Route progress" :value="54" style="--v5-size-progress-height: 2px" />
    <div style="position: relative; height: 2px"><J3RouteProgress inline :loading="routing" /></div>
    <J3Switch v-model="routing" label="Show route bar" />
  </J3Stack>
</template>
```

## Usage

Supply a numeric value only when progress is known. For several files, pass items and handle each retry separately.

### Do and don't

- Do: Give the track a descriptive label.
- Don't: Avoid showing a percentage for unknown progress.

### On phones

The caption wraps above the bar while the reading stays with its unit.

### Anatomy

1. **Track** shows the available length.
2. **Fill** follows the completed share.
3. **Caption** can include the current count.

## States

- Determinate (68%)
- Indeterminate (30% slide)
- RouteProgress (2 px)

## Keyboard

The progress bar adds no tab stop. When items includes a failed entry, its Retry J3Button is one tab stop and activates with Enter or Space.

## Accessibility

Renders a native progressbar role with aria-label (label, else caption, else "Progress"), aria-valuemin 0 and aria-valuemax (normalized positive max defaulting to 100, or item count when items are given). When a finite value or items array (including an empty array as 0/0) is provided, aria-valuenow reports the clamped value and the 3 px pill fill in color.v5.accent on color.v5.track clamps to 0–100 % with tabular readout text; without value or items, it runs an indeterminate 30 % bar sliding over v5.motion-progress-slide (1.1 s) and exposes loadingText (default "Loading") via aria-valuetext and the visible readout. Under prefers-reduced-motion or a provider with motion reduce, the indeterminate bar stops centred and determinate transitions stop. caption switches to a 416 px grid with a 12 / 18 px heading row and 12 / 16 px tabular readout (aria-hidden so screen readers read the progressbar values once). Passing items renders per-item status rows with a Retry J3Button on failed items that emits retry(item), or the #item slot. Selection follows the provider and defaults to on for content.

## Focus ring

- The retry button on a failed item: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `value` | `number` | No | — | Current value to display. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `unit` | `string` | No | `"%"` | Unit printed beside the value. |
| `items` | `readonly J3ProgressItem[]` | No | — | Ordered entries to display. |
| `caption` | `string` | No | — | Short supporting text. |
| `loadingText` | `string` | No | `"Loading"` | Message announced while loading. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ProgressItem; index: number }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | `item: J3ProgressItem` | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-motion-fast`
- `--v5-motion-progress-slide`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-progress-height`
- `--v5-size-space-10`
- `--v5-size-space-16`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
