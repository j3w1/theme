# @j3w1/ui 5.8.1 — J3Graph

Theme 5.8.1 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3graph/)

Inspect relationships between labelled nodes and directed links.

## Example

```vue
<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import {
  J3Button, J3Cluster, J3Graph, J3Stack, J3Text,
  type J3GraphGroup, type J3GraphLegendItem, type J3GraphLink, type J3GraphMethods, type J3GraphNode, type J3GraphNodeId,
} from "@j3w1/ui";

const graph = useTemplateRef<J3GraphMethods>("graph");
const selected = ref<J3GraphNodeId>("plan");
const note = ref("One pulse per click");
const groups: J3GraphGroup[] = [
  { id: "lead", label: "Routing", nodes: ["plan"] },
  { id: "work", label: "Workspace", nodes: ["review"] },
  { id: "design", label: "Documentation", parent: "work", nodes: ["docs"] },
];
const nodes: J3GraphNode[] = [
  { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", time: "14:15", counts: "2 open", x: 0, y: 20 },
  { id: "review", label: "Verifier", role: "Scout", model: "Neon", state: "review", time: "14:18", counts: "4 checks", x: 330, y: 20 },
  { id: "docs", label: "Docs", role: "Designer", model: "Astra", state: "queued", time: "14:20", counts: "1 revision", x: 330, y: 226 },
];
const links: J3GraphLink[] = [
  { id: "review", from: "plan", to: "review", label: "Review" },
  { id: "publish", from: "review", to: "docs", label: "Check" },
  { id: "draft", from: "plan", to: "docs", label: "Draft", pulse: true },
];
const legend: J3GraphLegendItem[] = [
  { state: "working", label: "Working" },
  { state: "review", label: "Review" },
  { state: "queued", label: "Queued" },
];

function pulse(): void {
  note.value = graph.value?.pulse("review") ? "Signal sent" : "Reduced motion · Review selected";
}
</script>

<template>
  <J3Stack>
    <J3Graph
      ref="graph"
      v-model="selected"
      :nodes="nodes"
      :groups="groups"
      :links="links"
      :legend="legend"
      :height="520"
    >
      <template #title="{ node }">{{ node.label }}</template>
      <template #time="{ node }">{{ node.time }}</template>
      <template #meta="{ node }">{{ node.model }} · {{ node.role }}</template>
      <template #counts="{ node }">{{ node.counts }}</template>
    </J3Graph>
    <J3Cluster>
      <J3Button @click="pulse">Pulse Review</J3Button>
      <J3Text :text="note" />
    </J3Cluster>
  </J3Stack>
</template>
```

## Usage

Set controls to true for the toolbar or external for custom controls. False and other strings leave the map static. Fit and zoom then have no effect.

### Identity colours

Use app colours for graph and map identities. Exclude orange, peach and salmon from 5° to 50°. Exclude blue from 190° to 250°.

Keep Working light blue beside its glyph. Reserve gold for warnings and questions.

### Do and don't

- Do: Fit the whole map on first load and keep labels legible.
- Don't: Do not treat a missing sample as a measured zero.

### On phones

Fleet maps read as an indented list. Wide maps open at readable zoom on the root card; Fit to view shows the whole map. Pinch to zoom.

### Anatomy

1. Labelled regions frame related nodes. Parents with two or more children share one trunk with straight branches; other links route around cards.

## States

- The component has one state; the examples above show it.

## Keyboard

Tab reaches the Zoom out, Zoom in and Fit to view toolbar buttons (when controls is true), each routed edge group (tabindex 0; focusing highlights the edge, its label pill border and connected endpoint chips), and the active node chip inside the graph plane (roving tabindex 0). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move focus through nodes in data order and pan off-screen nodes into view; Enter and Space select the focused node and emit update:modelValue and select; Escape clears edge hover or cancels an active pointer pan and restores the starting transform; pressing F inside an interactive graph fits the view. On keyboard focus, toolbar buttons draw J3Button's ring, routed edges draw a 1 px solid v5 focus ring 2 px outside with a focus-red pill border, and the active node chip draws a 1 px solid v5 focus ring 1 px inside its edge, never after a mouse press.

## Accessibility

Exposes the viewport as a named group (default "Graph") containing labelled region frames (supporting one level of parent nesting), an orthogonal visibility-grid SVG edge layer with measured text inside edge labels (estimated on the server), 12 px frame clearance, 8 px rounded bends, distinct per-edge ports (>= 24 px apart on shared sides), 8 x 8 swept arrowheads at the end of a >= 16 px post-rounding straight final segment, black label pills on the longest straight segment, and J3NodeChip cards. External toolbars can read the exposed readonly zoom scale alongside fit(), zoomIn(), zoomOut(), focus() and pulse(). Each edge group carries role img and an accessible label naming its endpoints and label; missing-endpoint or unroutable links are skipped safely and reported via route-failed, while cyclic and self-loop links route safely without zero-length or NaN paths. Live edges and one-shot pulse(id, options) animate a slow, small comet along the exact SVG path (110 px/s with an 850 ms pause); prefers-reduced-motion: reduce, a provider with motion reduce, or [data-j3-motion="reduce"] stops all comet and layout animation immediately, returns false from pulse(), and leaves live edges in v5 bright. Identity colours on nodes, regions, links and legend keys accept approved v5 role keys, strict single custom properties (var(--color-v5-...) or var(--j3-...)), or strictly validated app identity literals parsed in JavaScript with zero CSS injection; region frames meet 3:1 and labels 4.5:1 on black (lightening dark inputs and redirecting banned 5–50 degree orange/peach/salmon and 190–250 degree blue identity hues to v5 rose, while semantic Working blue on J3Status and semantic gold warning/question paint stay untouched). On touch, one finger scrolls the page at the fitted scale; two fingers pan and pinch to zoom, and once zoomed in one finger pans. Selection follows the provider and defaults to on for content.

## Focus ring

- The Zoom out toolbar button (when controls is true): J3Button's ring.
- The Zoom in toolbar button (when controls is true): J3Button's ring.
- The Fit to view toolbar button (when controls is true): J3Button's ring.
- Each routed edge group (tabindex 0; also highlights its label pill stroke): 1 px solid v5 focus red, 2 px outside its edge.
- The active node chip inside the graph plane (roving tabindex 0): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `nodes` | `readonly J3GraphNode[]` | No | — | Set color for an identity colour: the card keeps a quiet 1 px border and paints its role icon in that colour (lightened to 3:1 on black when weak). Pass children on a node to list its workers indented below it on one thin left line (at most fleetLimit, then +N more). |
| `links` | `readonly J3GraphLink[]` | No | — | Set id, from, to and label. From two children on, a parent automatically shares one curved trunk with a small round port at the parent edge; other links route around intervening nodes. color reaches the line, its arrow and its signal; signalColor sets the signal alone. |
| `groups` | `readonly J3GraphGroup[]` | No | — | Use { id, label, nodes } and an optional parent id for one nested level. color draws the region frame and label; a colour under 3:1 (frame) or 4.5:1 (label) on black is lightened to it. |
| `legend` | `readonly J3GraphLegendItem[]` | No | — | Use { color, label } for a 12 × 3 px line key. All node states appear too. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `height` | `number` | No | `400` | Height of the visible area in pixels. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `density` | `"default" \| "compact"` | No | `"default"` | Compact uses 8 px insets and a 6 px node gap. |
| `layout` | `"auto" \| "fixed" \| J3GraphLayoutFn` | No | `"auto"` | Use fixed for absolute positions or supply a function of { width, height, nodes, groups, measure }. Return { nodes, groups } with id, x, y and width, plus height for groups. measure(id) gives the rendered card height. Resizing repacks the map. |
| `highlight` | `readonly (string \| number)[]` | No | — | Pass an array of node ids to keep a chain bright. An empty array clears the highlight. |
| `controls` | `boolean \| "external"` | No | `true` | Use true for built-in controls or external for a custom toolbar. All other values disable interaction, fit and zoom. |
| `fleetLimit` | `number` | No | `3` | Maximum indented child rows shown under a node before +N more (default 3). |
| `phoneList` | `boolean` | No | — | Show the whole hierarchy as an indented list on phone widths (automatic when any node has children). |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `glyph` | `props: J3GraphSlotProps` | Provide custom glyph content. |
| `label` | `props: J3GraphSlotProps` | Visible or accessible name of the control. |
| `title` | `props: J3GraphSlotProps` | Heading for the content. |
| `state` | `props: J3GraphSlotProps` | Current interaction or workflow state. |
| `time` | `props: J3GraphSlotProps` | Short time displayed with the entry. |
| `meta` | `props: J3GraphSlotProps` | Supporting information for the entry. |
| `counts` | `props: J3GraphSlotProps` | Summary counts below the title. |
| `legend` | `props: J3GraphLegendSlotProps` | Use { color, label } for a 12 × 3 px line key. All node states appear too. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3GraphNodeId` | Write the new value to modelValue. |
| `select` | `node: J3GraphNode` | Emits the chosen entry. |
| `hover` | `nodeId: J3GraphNodeId \| null` | Emits the node id on hover or focus and null on leave or blur. |
| `route-failed` | `linkIds: readonly (string \| number)[]` | Reports unroutable link ids as an array, using the link index for a missing id. |
| `layout-error` | `error: unknown` | Emits the thrown error and keeps the previous placement. Use a stable layout function to avoid repacking on data updates. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `fit` | — | `void` | Centre all nodes, regions and routes up to 100%. |
| `focus` | `index: number` | `void` | Focus the underlying control. |
| `pulse` | `linkId: string \| number, options?: J3GraphPulseOptions` | `boolean` | Call pulse(linkId) once per event; pulse(linkId, { kind: 'fail' \| 'question' }) or pulse(linkId, { color }) colours that signal. Reduced motion suppresses the signal. |
| `zoomIn` | — | `void` | Zoom in around the centre. |
| `zoomOut` | — | `void` | Zoom out around the centre. |

| Exposed property | Access | Type | Description |
| --- | --- | --- | --- |
| `zoom` | `readonly property (not callable)` | `number` | Current zoom ratio. 1 means 100%. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-data-rule`
- `--color-v5-divider`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-subtle`
- `--color-v5-surface`
- `--color-v5-text`
- `--color-v5-violet`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-8`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
