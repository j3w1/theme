# @j3w1/ui 5.8.1 — J3Status

Theme 5.8.1 · Data display > Labels and status

[Documentation](https://j3w1.github.io/theme/components/j3status/)

Describe a live state with both a glyph and a word.

## Example

```vue
<script setup lang="ts">
import { J3Status, J3Table, type J3StatusState } from "@j3w1/ui";

const presence: J3StatusState[] = ["online", "away", "busy", "offline"];
const states: J3StatusState[] = [
  "online", "away", "busy", "working", "needs-you", "waiting", "review", "merged", "queued", "ok", "success", "failed", "error",
  "idle", "unknown", "absent", "warning", "info", "offline",
];
const variants = [
  { name: "tinted", title: "Tinted" },
  { name: "plain", title: "Plain" },
  { name: "boxed", title: "Boxed" },
  { name: "solid", title: "Solid" },
] as const;
const sizes = [{ value: undefined, title: "Regular" }, { value: "sm", title: "Small" }] as const;

const columns = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];
const dispatches: { id: string; city: string; state: J3StatusState; boxes: number }[] = [
  { id: "R14", city: "Arequipa", state: "working", boxes: 18 },
  { id: "R15", city: "Lima", state: "review", boxes: 6 },
  { id: "R16", city: "Cusco", state: "failed", boxes: 25 },
];
</script>

<template>
  <div class="sample">
    <div class="row">
      <J3Status v-for="state in presence" :key="state" :state="state" :live="state === 'online'" />
    </div>
    <div class="row card">
      <strong>Dispatch queue</strong>
      <J3Status state="working" label="Packing" live variant="boxed" />
      <J3Status state="failed" variant="solid" :count="3" />
    </div>
    <div v-for="variant in variants" :key="variant.name" class="variant">
      <h4>{{ variant.title }}</h4>
      <div v-for="size in sizes" :key="size.title" class="line">
        <small>{{ size.title }}</small>
        <div class="row">
          <J3Status
            v-for="(state, index) in states" :key="state" :state="state" :size="size.value" :variant="variant.name"
            :count="variant.name === 'solid' ? index + 1 : undefined"
          />
        </div>
      </div>
    </div>
    <h4 class="table-title">Dispatches</h4>
    <J3Table :rows="dispatches" :columns="columns" label="Dispatches">
      <template #cell="{ column, row, value }">
        <J3Status v-if="typeof column !== 'string' && column.key === 'state'" size="sm" :state="(row as (typeof dispatches)[number]).state" />
        <template v-else>{{ value }}</template>
      </template>
    </J3Table>
  </div>
</template>

<style scoped>
.sample {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-16);
  min-width: 0;
  font-size: var(--v5-type-font-ui);
  line-height: 1.5;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-6);
}

.card {
  padding: var(--v5-size-space-12);
  background: var(--color-v5-raised);
}

.card strong {
  margin-right: auto;
  color: var(--color-v5-heading);
}

.variant {
  display: grid;
  gap: var(--v5-size-space-8);
}

h4 {
  margin: 0;
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-h4);
  line-height: var(--v5-type-leading-heading);
}

.table-title {
  margin-bottom: -10px;
}

.line {
  display: grid;
  grid-template-columns: 7ch 1fr;
  gap: var(--v5-size-space-12);
}

.line small {
  color: var(--color-v5-subtle);
  font-size: var(--v5-type-font-caption);
}

@media (max-width: 760px) {
  .line {
    grid-template-columns: 1fr;
    gap: var(--v5-size-space-4);
  }
}
</style>
```

## Usage

Use a plain state in a sentence. Reserve the solid fill for a count or an urgent action.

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

Shows one glyph and a word, never colour alone: the word is the default slot, else the label, else the state's word (Needs you for needs-you, Waiting for waiting, Blocked with a danger cross for blocked, Down for down); a failed, fail, error or absent state labelled offline keeps that label but takes the failed glyph and tone. Operational states follow Orca's cues: working uses v5 gold with a 2 x 4 upright moving dot spinner that stands still under reduced motion, needs-you and waiting use v5 status-attention orange (v5 orange-solid in solid variant), merged uses v5 status-merged purple (v5 merged-solid in solid variant) with a merge mark, review uses v5 heading white, queued uses darker secondary rose v5 muted with an empty ring, and ok/success and failed/error keep status-ok green and status-danger red. Each state has one glyph (a check only for ok and success); presence states (online, away, busy, offline, also set by those labels) show an 8 px presence dot told apart by shape (filled, half, bar, hollow ring) as their only glyph. The glyph is hidden from assistive technology. The glyph is 9 px at the chip's 11.5 px text (8 px at sm) and scales with the text. The chip is 16 px tall (14 px at size sm) on a 12 % tint of its tone, never truncated or wrapped; variants plain, tinted (default), boxed (a 1 px frame) and solid. live pulses the same glyph or dot with v5.motion-progress-slide and stops under reduced motion. A count is shown in the chip and read as its number only, written as 1,200 in every locale. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — | Current interaction or workflow state. |
| `tone` | `"ok" \| "warn" \| "danger" \| "info" \| "violet" \| "quiet" \| "bright" \| "working" \| "attention" \| "review" \| "merged" \| "queued"` | No | — | Choose violet or bright for emphasis, or use a semantic status tone. |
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

- `--color-v5-bright`
- `--color-v5-gold`
- `--color-v5-gold-solid`
- `--color-v5-green-solid`
- `--color-v5-heading`
- `--color-v5-merged-solid`
- `--color-v5-muted`
- `--color-v5-orange-solid`
- `--color-v5-primary`
- `--color-v5-red-solid`
- `--color-v5-select`
- `--color-v5-sky-solid`
- `--color-v5-status-attention`
- `--color-v5-status-danger`
- `--color-v5-status-info`
- `--color-v5-status-merged`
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
