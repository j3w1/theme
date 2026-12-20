# @j3w1/ui 5.0.0-alpha.0 — J3Avatar

Theme 5.0.0-alpha.0 · Data display > Labels and status

[Documentation](https://j3w1.github.io/theme/components/j3avatar/)

Identify a person or conversation in a small round slot.

## Example

```vue
<script setup lang="ts">
import { J3Avatar, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Avatar name="Ana" :size="24" presence="online" />
    <J3Avatar name="J3" :size="32" presence="away" />
    <J3Avatar name="Ming" :size="32" presence="busy" />
    <J3Avatar name="Rafael" :size="40" presence="offline" />
  </J3Cluster>
</template>
```

## Usage

Supply a name for the accessible label and fallback initials. Keep delivery state outside the portrait.

### Do and don't

- Do: Always pass
- Do: name
- Do: so initials render crisply whenever an image is missing.
- Don't: Don’t use square avatars — circular 50% shape is reserved semantically for people.

### On phones

The circular mark keeps its proportions as the adjacent name wraps.

## States

- Small (24 px)
- Medium (32 px)
- Alt tint

## Keyboard

The avatar adds no tab stop.

## Accessibility

Renders a circular span sized in rem from size (default 28 px) so it scales with root text size; draws a 1 px v5 line frame on v5 canvas with bold 12 / 12 px v5 heading initials (first two characters of name, or ? when unset). An informative portrait requires name (or an explicit aria-label or aria-labelledby): with name or presence it exposes role img and aria-label combining them with a middot (e.g. Ana · online), with only caller aria-label or aria-labelledby it exposes role img with that caller name, and without any name it is hidden from assistive technology as decorative (aria-hidden true, no role img). When src is provided it renders a covering image with empty alt and falls back to initials if the image fails to load (including a server-rendered image that already failed before hydration), resetting when src changes. Optional presence renders an 8 px bottom-right dot framed by a 1 px v5 canvas cutout ring, distinguished by both colour and shape: online filled v5 green, away half v5 gold, busy v5 danger with a horizontal v5 canvas bar, and offline a hollow v5 muted ring. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | No | — |
| `src` | `string` | No | — |
| `size` | `number` | No | `28` |
| `presence` | `"online" \| "away" \| "busy" \| "offline"` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--v5-size-hair`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
