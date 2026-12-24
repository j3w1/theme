# @j3w1/ui 5.0.0-alpha.0 — J3Chip

Theme 5.0.0-alpha.0 · Data display > Labels and status

[Documentation](https://j3w1.github.io/theme/components/j3chip/)

Keep a version, identifier or removable label compact.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Badge, J3Chip, J3Cluster, J3Stack } from "@j3w1/ui";

const selected = ref<"All" | "New" | "Changed">("All");
const filters = ref(["Ready", "Peru", "In stock"]);
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Chip :pressed="selected === 'All'" @click="selected = 'All'">
        <span>All</span>
        <J3Badge :label="70" />
      </J3Chip>
      <J3Chip :pressed="selected === 'New'" @click="selected = 'New'">
        <span>New</span>
        <J3Badge :label="10" />
      </J3Chip>
      <J3Chip label="Changed" :pressed="selected === 'Changed'" @click="selected = 'Changed'" />
      <J3Chip label="Archived" :pressed="false" disabled />
    </J3Cluster>
    <J3Cluster>
      <J3Chip
        v-for="item in filters"
        :key="item"
        :label="item"
        removable
        @remove="filters = filters.filter((entry) => entry !== item)"
      />
      <J3Chip label="Violet" tone="violet" />
      <J3Chip label="R14" variant="code" />
      <J3Chip label="v5.0.0" variant="version" />
      <J3Chip label="USD" variant="unit" />
    </J3Cluster>
  </J3Stack>
</template>
```

## Usage

Code and version variants have a raised surface. Give removable chips a useful label for their remove action.

### Do and don't

- Do: Keep chip labels to 1–2 words.
- Don't: Don’t use chips for primary submit actions; use J3Button.

### On phones

Swipe long filter strips to see more chips and tap a label to change the filter.

### Anatomy

1. **Label** identifies a short value.
2. **Pressed state** uses a wine fill.
3. **Remove** is a separate action when available.

## States

- Default
- Selected
- Focus
- Disabled (38%)

## Keyboard

Static and unit chips add no tab stop. When pressed is boolean (on non-unit chips), the chip is a native button with aria-pressed (Tab reaches it, Enter and Space toggle it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle chip, its remove button is one tab stop (Enter or Space emits remove, drawing a 1 px solid v5 focus ring at 0 px offset). Disabled chips are skipped.

## Accessibility

Renders a 22 px tall square tag, filter button, removable chip, or non-interactive currency unit at 11 / 20 px mono text (v5.type.font-caption) with 0 7 px padding. Static chips use a 1 px v5 line frame on v5 canvas with v5 hover under pointer and v5 text rose (or ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, violet v5 violet, bright v5 heading); variant code uses v5 raised with v5 heading, variant version uses v5 raised with v5 text, and variant unit renders a non-interactive span sized with clamp(v5.type.font-caption, 0.7em, v5.type.font-h3) at 1.1 line-height so it scales beside monetary amounts. Toggle chips (pressed boolean) rest on v5 canvas with a 1 px v5 edge frame, take v5 ghost-hover under pointer when unpressed, and when aria-pressed is true fill with v5 select (with a v5 select border when enabled and a transparent border when disabled), v5 on-hover under pointer and v5 on-press while held (D-062), with bold v5 heading text. Removable chips draw a 7 px 1 px-stroke cross inside a 14 px square with an invisible 24 px hit target (v5 chip-remove at rest, v5 selected fill and v5 accent ink on hover and keyboard focus), labelled Remove plus the chip text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Disabled chips fade to 38 % with cursor not-allowed and no hover lift. Selection follows the provider and defaults to off for chrome.

## Focus ring

- A toggle chip (when pressed is set): 1 px solid v5 focus red, 2 px outside its edge.
- The remove button (when removable is set): 1 px solid v5 focus red, 0 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string \| number` | No | — | Visible or accessible name of the control. |
| `tone` | `"quiet" \| "ok" \| "warn" \| "danger" \| "info" \| "violet" \| "bright" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"quiet"` | Choose violet or bright for emphasis, or use a semantic status tone. |
| `variant` | `"code" \| "version" \| "unit"` | No | — | Use unit for a non-interactive currency code beside an amount. |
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
- `--color-v5-chip-remove`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-ghost-hover`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-raised`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-sky`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-chip-height`
- `--v5-size-control-icon-gap`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-h3`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
