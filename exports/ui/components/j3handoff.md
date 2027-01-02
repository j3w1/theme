# @j3w1/ui 5.8.1 — J3Handoff

Theme 5.8.1 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3handoff/)

Show what passes, drops or flags between agent stages.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import {
  J3Handoff,
  type J3HandoffStage,
  type J3HandoffStep,
  type J3HandoffViewMode,
} from "@j3w1/ui";

const selected = ref<string | number | null>("h2");
const view = ref<J3HandoffViewMode>("relay");

const stages: readonly J3HandoffStage[] = [
  { id: "lead", label: "Lead", role: "Planner", state: "ok", time: "14:00" },
  { id: "builder", label: "Builder", role: "Implementer", state: "ok", time: "14:09" },
  { id: "reviewer", label: "Reviewer", role: "Verifier", state: "working", time: "14:15" },
  { id: "merger", label: "Merger", state: "queued" },
];

const handoffs: readonly J3HandoffStep[] = [
  {
    id: "h1",
    from: "lead",
    to: "builder",
    label: "Dispatch brief",
    time: "14:01",
    items: [
      { id: "brief", label: "Acceptance criteria", status: "passed", value: "4 items", kind: "spec" },
      { id: "paths", label: "Target paths", status: "passed", value: "packages/ui/src/", kind: "scope" },
      { id: "chat", label: "Earlier brainstorm notes", status: "dropped", value: "12 lines", reason: "Trimmed to fit dispatch brief", kind: "context" },
    ],
  },
  {
    id: "h2",
    from: "builder",
    to: "reviewer",
    label: "Review candidate",
    time: "14:11",
    live: true,
    items: [
      { id: "diff", label: "Committed diff", status: "passed", value: "8 files", kind: "git" },
      { id: "ci", label: "Hosted CI run", status: "passed", value: "release-gate green", kind: "proof" },
      { id: "local", label: "Scratch benchmark", status: "dropped", reason: "Not attached to review packet", kind: "artifact" },
      { id: "budget", label: "Gzip size budget", status: "flagged", value: "21.4 KiB", reason: "Confirm tight ceiling after first CI measurement", kind: "check" },
    ],
  },
  {
    id: "h3",
    from: "reviewer",
    to: "merger",
    label: "Merge verdict",
    items: [
      { id: "verdict", label: "Review verdict", status: "flagged", reason: "Awaiting final sign-off" },
    ],
  },
];
</script>

<template>
  <J3Handoff
    v-model="selected"
    v-model:view="view"
    label="Release relay"
    :stages="stages"
    :handoffs="handoffs"
  />
</template>
```

## Usage

List stages and handoffs in order. Leave missing fields unset to show Not recorded. Use arrow keys to step across stages, or switch to View as table.

### Do and don't

- Do: State why an item was dropped or flagged when known.
- Do: Leave unknown values unset so they read Not recorded.
- Don't: Do not invent missing times or reasons.
- Don't: Do not rely on colour alone for dropped or flagged items.

### On phones

Stacks stages with curved connectors and fits narrow screens. Switch to View as table to read every row.

### Anatomy

1. Header with title, counts and View as table toggle.
2. Stage cards joined by curved connectors and step badges.
3. Handoff cards grouping passed, dropped and flagged items.

## States

- Relay view, table view, unrecorded values and empty state.

## Keyboard

Tab moves from the View as table toggle button (J3Button focus ring) to the active stage or curved handoff connector inside the relay track (roving tabindex 0). ArrowRight, ArrowDown, ArrowLeft, ArrowUp, Home and End move focus across stages and connectors in relay order; Enter and Space select the focused stage or handoff and emit update:modelValue and select. On keyboard focus, stage buttons draw a 1 px solid v5 focus ring 2 px outside their edge and curved connector buttons draw a 1 px solid v5 focus ring 1 px inside, never after a mouse press.

## Accessibility

Renders a named section on true-black surfaces with quiet divider frames (rgb(42, 26, 26)) showing ordered agent stages joined by curved SVG Bezier connectors (horizontal S-curves on wide viewports with equal-height top-aligned sibling cards, vertical S-curves below 640 px with compact content-sized cards and zero horizontal overflow) and per-handoff detail cards. Dropped and flagged items never rely on colour alone: each sits under its own group heading and carries a distinct glyph with an accessible name (✓ Passed, ✕ Dropped, ▲ Flagged) plus distinct quiet neutral borders and strike-through for dropped items (dashed border, dashed connector) and dotted border for flagged items, with no coloured frames or one-sided coloured lines. Only one item is selected at a time (white text on soft tint). Missing values where they matter render explicitly as "Not recorded" (or notRecordedLabel), leaving empty optional fields out. A View as table toggle switches to semantic true-black stages and handoff-items tables separated by quiet hairlines with explicit outcome words, captions and column scopes; an aria-live polite status region announces selection and view changes. Live connector pulses stop completely under prefers-reduced-motion: reduce and J3Provider motion="reduce". Selection follows the provider and defaults to on for content.

## Focus ring

- The active stage card in the relay track (roving tabindex 0): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Agent handoff"` | Visible title and accessible name for the handoff view. |
| `stages` | `readonly J3HandoffStage[]` | No | — | Ordered agent stages in the relay. |
| `handoffs` | `readonly J3HandoffStep[]` | No | — | Ordered handoffs joining stages, each listing passed, dropped and flagged items. |
| `modelValue` | `string \| number \| null` | No | — | Selected stage or handoff id. |
| `view` | `"relay" \| "table"` | No | — | Switches between the curved relay view and the semantic table fallback. |
| `notRecordedLabel` | `string` | No | `"Not recorded"` | Explicit wording rendered whenever an optional value is missing or empty. |
| `emptyMessage` | `string` | No | `"No stages recorded."` | Text shown when stages is empty. |
| `selectable` | `boolean \| "all"` | No | — | Controls text selection inside the handoff view. |

| Slot | Props | Description |
| --- | --- | --- |
| `actions` | — | Extra header actions placed beside View as table. |
| `empty` | — | Replaces the empty message when no stages are recorded. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `id: string \| number \| null` | Emits the selected stage or handoff id. |
| `update:view` | `view: J3HandoffViewMode` | Emits when switching between relay and table views. |
| `select` | `selection: J3HandoffSelection` | Emits the chosen stage or handoff record. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Moves focus to the active relay item or table toggle. |
| `setView` | `view: "relay" \| "table"` | `void` | Switches between relay and table views. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-divider`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-status-danger`
- `--color-v5-status-ok`
- `--color-v5-status-warn`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-progress-slide`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Timeline](https://j3w1.github.io/theme/components/j3timeline/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
