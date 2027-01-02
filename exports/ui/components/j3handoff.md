# @j3w1/ui 5.8.1 — J3Handoff

Theme 5.8.1 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3handoff/)

Show a task moving from one agent to the next, including what went along, what was left behind and what was flagged.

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

Pass ordered stages and handoffs. Leave missing fields unset so the component labels them Not recorded instead of inventing values. Use arrow keys to step across stages and curved connectors, or switch to View as table for the full tabular breakdown.

### Do and don't

- Do: Record dropped and flagged items with an explicit reason whenever known.
- Do: Leave unknown timestamps, roles or values unset so they render as Not recorded.
- Don't: Do not invent placeholder timestamps or reasons when a handoff did not record them.
- Don't: Do not rely on colour alone to tell dropped or flagged items apart.

### On phones

Stacks stages vertically with curved connectors and zero horizontal page overflow. Switch to View as table to inspect every handoff row.

### Anatomy

1. Header with title, recorded counts and View as table toggle.
2. Curved relay track joining agent stage cards with cubic Bezier connectors and step badges.
3. Per-handoff breakdown cards grouping passed, dropped and flagged items with glyphs, tags and distinct borders.

## States

- Default relay view with passed, dropped and flagged items, unrecorded values, table fallback and empty state.

## Keyboard

Tab moves from the View as table toggle button (J3Button focus ring) to the active stage or curved handoff connector inside the relay track (roving tabindex 0). ArrowRight, ArrowDown, ArrowLeft, ArrowUp, Home and End move focus across stages and connectors in relay order; Enter and Space select the focused stage or handoff and emit update:modelValue and select. On keyboard focus, stage buttons draw a 1 px solid v5 focus ring 2 px outside their edge and curved connector buttons draw a 1 px solid v5 focus ring 1 px inside, never after a mouse press.

## Accessibility

Renders a named section showing ordered agent stages joined by curved SVG Bezier connectors (horizontal S-curves on wide viewports, vertical S-curves below 640 px with zero horizontal overflow) and per-handoff detail cards listing passed, dropped and flagged items. Dropped and flagged items never rely on colour alone: each carries a distinct glyph (✓ passed, ✕ dropped, ▲ flagged), an uppercase text tag, dedicated section grouping, and distinct quiet neutral border/text styling on true-black surfaces (dashed border and strike-through for dropped, dotted border for flagged, dashed curved connector when items were dropped, with no coloured frames or one-sided coloured lines). Missing or empty optional values render explicitly as "Not recorded" (or notRecordedLabel) and nothing is invented. A View as table toggle switches to semantic stages and handoff-items tables with captions and column scopes, and an aria-live polite status region announces selection and view changes. Live connector pulses stop completely under prefers-reduced-motion: reduce. Selection follows the provider and defaults to on for content.

## Focus ring

- The View as table toggle button: J3Button's ring.
- The active stage card in the relay track (roving tabindex 0): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Agent handoff"` | Visible title and accessible name for the handoff view. |
| `stages` | `readonly J3HandoffStage[]` | No | — | Ordered agent stages in the relay. |
| `handoffs` | `readonly J3HandoffStep[]` | No | — | Ordered handoffs joining stages, each listing passed, dropped and flagged items. |
| `modelValue` | `string \| number \| null` | No | — | Selected stage or handoff id. |
| `view` | `"relay" \| "table"` | No | `"relay"` | Switches between the curved relay view and the semantic table fallback. |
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
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-status-danger`
- `--color-v5-status-ok`
- `--color-v5-status-warn`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-surface`
- `--color-v5-text`
- `--color-v5-zebra`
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
