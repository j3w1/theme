# @j3w1/ui 5.8.0 — J3Badge

Theme 5.8.0 · Data display > Labels and status

[Documentation](https://j3w1.github.io/theme/components/j3badge/)

Emphasise a short count or state in a header.

## Example

```vue
<script setup lang="ts">
import { J3Badge, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Badge label="ok" tone="ok" />
    <J3Badge label="warning" tone="warn" />
    <J3Badge label="error" tone="danger" />
    <J3Badge label="info" tone="info" />
  </J3Cluster>
</template>
```

## Usage

Pair a count with a noun. Use J3Status for routine state in a row.

### Do and don't

- Do: Attach the count to the item it describes.
- Don't: Do not let a status replace the name of the record.

### On phones

Keep the count beside its label. The parent control owns the touch target.

### Anatomy

1. A hairline outline surrounds a compact count. Text and colour identify the kind of count.

## States

- The component has one state; the examples above show it.

## Keyboard

A static badge adds no tab stop. When pressed is boolean, the badge is one button tab stop (Enter and Space activate it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle badge, its remove button is a tertiary icon-only J3Button tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge. Disabled badges are skipped.

## Accessibility

Renders a compact square label or count at 16 px min-height with 0 4 px padding, a 1 px v5 line frame on v5 canvas, and 11 / 14 px mono text (v5.type.font-caption). Finite number labels are written as 1,200 in every locale; the default slot replaces label. quiet draws in v5 muted, ok in v5 green, warn in v5 gold, danger in v5 danger, info in v5 sky, and action in v5 accent with a matching v5 accent border; J3Status states resolve to their tones. Placed as a direct child of J3Chip, it renders as a 16 px rounded count pill (999 px radius, 10 / 16 px bold v5 text on v5 track, switching to v5 canvas and v5 heading on a pressed chip, while tone action keeps v5 accent ink). When removable on a non-toggle badge, it renders a 32 px square tertiary icon-only J3Button with an 18 px close icon, labelled Remove plus the badge text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Selection follows the provider and defaults to off for chrome.

## Focus ring

- A toggle badge (when pressed is set): 1 px solid v5 focus red, 2 px outside its edge.
- The remove button (when removable): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string \| number` | No | — | Visible or accessible name of the control. |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "action" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` | Semantic colour treatment. |
| `variant` | `"default" \| "count"` | No | — | Choose a visual treatment. |
| `removable` | `boolean` | No | `false` | Show a remove action. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `pressed` | `boolean` | No | — | Current toggle state. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |
| `remove` | — | Fires when the user requests remove. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-sky`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
