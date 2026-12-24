# @j3w1/ui 5.0.0-alpha.0 — J3Status

Theme 5.0.0-alpha.0 · Data display > Labels and status

[Documentation](https://j3w1.github.io/theme/components/j3status/)

Describe a live state with both a glyph and a word.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Status, type J3StatusState } from "@j3w1/ui";

const states: J3StatusState[] = ["working", "review", "ok", "failed", "waiting", "idle", "queued", "unknown", "absent"];
</script>

<template>
  <J3Cluster>
    <J3Status v-for="state in states" :key="state" :state="state" />
    <!-- A tone replaces the state's own colour. -->
    <J3Status state="ok" tone="violet" label="Violet" />
    <J3Status state="review" tone="bright" label="Bright" />
  </J3Cluster>
</template>
```

## Usage

Change the state to compare the full mark set. Keep unknown separate from idle and absent.

### Do and don't

- Do: Always pair glyph + word.
- Don't: Never use colour alone to communicate state.

### On phones

The word and glyph stay together so colour is never the only indicator.

### Anatomy

1. **Glyph** identifies the state alongside its label. The same glyph pulses when live.
2. **Count** follows the label in bold.

## States

- Inline
- Live pulse
- Boxed

## Keyboard

The status adds no tab stop.

## Accessibility

Shows one glyph and a word, never colour alone: the word is the default slot, else the label, else the state's word (Down for state down); a failed, fail, error or absent state labelled offline keeps that label but takes the failed glyph and tone. Each state has one glyph (a check only for ok and success); presence states (online, away, busy, offline, also set by those labels) show an 8 px presence dot told apart by shape (filled, half, bar, hollow ring) as their only glyph. The glyph is hidden from assistive technology. The glyph is 9 px at the chip's 11.5 px text (8 px at sm) and scales with the text. The chip is 16 px tall (14 px at size sm) on a 12 % tint of its tone, never truncated or wrapped; variants plain, tinted (default), boxed (a 1 px frame) and solid. live pulses the same glyph or dot with v5.motion-progress-slide and stops under reduced motion. A count is shown in the chip and read as its number only, written as 1,200 in every locale. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — | Current interaction or workflow state. |
| `tone` | `"ok" \| "warn" \| "danger" \| "info" \| "violet" \| "quiet" \| "bright"` | No | — | Choose violet or bright for emphasis, or use a semantic status tone. |
| `live` | `boolean` | No | `false` | Pulse the single status symbol. |
| `boxed` | `boolean` | No | `false` | Use a framed status treatment. |
| `variant` | `"plain" \| "tinted" \| "boxed" \| "solid"` | No | `"tinted"` | Choose tinted, plain, boxed or solid. |
| `size` | `"sm"` | No | — | Use sm in dense tables. |
| `count` | `number` | No | — | Use a number to add a bold count. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `glyph` | — | Provide custom glyph content. |

## Tokens

- `--color-v5-gold-solid`
- `--color-v5-green-solid`
- `--color-v5-heading`
- `--color-v5-primary`
- `--color-v5-red-solid`
- `--color-v5-sky-solid`
- `--color-v5-status-danger`
- `--color-v5-status-info`
- `--color-v5-status-ok`
- `--color-v5-status-quiet`
- `--color-v5-status-violet`
- `--color-v5-status-warn`
- `--color-v5-violet-solid`
- `--v5-motion-progress-slide`
- `--v5-size-hair`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
