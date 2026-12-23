# @j3w1/ui 5.0.0-alpha.0 — J3Graph

Theme 5.0.0-alpha.0 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3graph/)

Inspect relationships between labelled nodes and directed links.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Graph, type J3GraphGroup, type J3GraphLink, type J3GraphNode } from "@j3w1/ui";

const selected = ref<string | number>("plan");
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
</script>

<template>
  <J3Graph v-model="selected" label="Review handoffs" :nodes="nodes" :groups="groups" :links="links" :height="420" />
</template>
```

## Usage

Set controls to true for the toolbar or external for custom controls. False and other strings leave the map static. Fit and zoom then have no effect.

### On phones

Pinch to zoom. A vertical swipe scrolls the page at the fitted scale.

## States

- The component has one state; the examples above show it.

## Keyboard

Tab reaches the Zoom out, Zoom in and Fit to view toolbar buttons (when controls is true), each routed edge group (tabindex 0; focusing highlights the edge, its label pill border and connected endpoint chips), and the active node chip inside the graph plane (roving tabindex 0). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move focus through nodes in data order and pan off-screen nodes into view; Enter and Space select the focused node and emit update:modelValue and select; Escape clears edge hover or cancels an active pointer pan and restores the starting transform; pressing F inside an interactive graph fits the view. On keyboard focus, toolbar buttons draw J3Button's ring, routed edges draw a 1 px solid v5 focus ring 2 px outside with a focus-red pill border, and the active node chip draws a 1 px solid v5 focus ring 1 px inside its edge, never after a mouse press.

## Accessibility

Exposes the viewport as a named group (default "Graph") containing labelled region frames (supporting one level of parent nesting), an orthogonal visibility-grid SVG edge layer with 12 px frame clearance, 8 px rounded bends, distinct per-edge ports (>= 24 px apart on shared sides), 8 x 8 swept arrowheads at the end of a >= 16 px post-rounding straight final segment, black label pills on the longest straight segment, and J3NodeChip cards. External toolbars can read the exposed readonly zoom scale alongside fit(), zoomIn(), zoomOut(), focus() and pulse(). Each edge group carries role img and an accessible label naming its endpoints and label; missing-endpoint or unroutable links are skipped safely and reported via route-failed, while cyclic and self-loop links route safely without zero-length or NaN paths. Live edges and one-shot pulse(id, options) animate a slow, small comet along the exact SVG path (110 px/s with an 850 ms pause); prefers-reduced-motion: reduce, a provider with motion reduce, or [data-j3-motion="reduce"] stops all comet and layout animation immediately, returns false from pulse(), and leaves live edges in v5 bright. Identity colours on nodes, regions, links and legend keys accept approved v5 role keys, strict single custom properties (var(--color-v5-...) or var(--j3-...)), or strictly validated app identity literals parsed in JavaScript with zero CSS injection; region frames meet 3:1 and labels 4.5:1 on black (lightening dark inputs and redirecting banned 5–50 degree orange/peach/salmon and 190–250 degree blue identity hues to v5 rose, while semantic Working blue on J3Status and semantic gold warning/question paint stay untouched). Selection follows the provider and defaults to on for content.

## Focus ring

- The Zoom out toolbar button (when controls is true): J3Button's ring.
- The Zoom in toolbar button (when controls is true): J3Button's ring.
- The Fit to view toolbar button (when controls is true): J3Button's ring.
- Each routed edge group (tabindex 0; also highlights its label pill stroke): 1 px solid v5 focus red, 2 px outside its edge.
- The active node chip inside the graph plane (roving tabindex 0): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `nodes` | `readonly J3GraphNode[]` | No | — |
| `links` | `readonly J3GraphLink[]` | No | — |
| `groups` | `readonly J3GraphGroup[]` | No | — |
| `legend` | `readonly J3GraphLegendItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `height` | `number` | No | `400` |
| `label` | `string` | No | — |
| `density` | `"default" \| "compact"` | No | `"default"` |
| `layout` | `"auto" \| "fixed" \| J3GraphLayoutFn` | No | `"auto"` |
| `highlight` | `readonly (string \| number)[]` | No | — |
| `controls` | `boolean \| "external"` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `glyph` | `props: J3GraphSlotProps` |
| `label` | `props: J3GraphSlotProps` |
| `title` | `props: J3GraphSlotProps` |
| `state` | `props: J3GraphSlotProps` |
| `time` | `props: J3GraphSlotProps` |
| `meta` | `props: J3GraphSlotProps` |
| `counts` | `props: J3GraphSlotProps` |
| `legend` | `props: J3GraphLegendSlotProps` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: J3GraphNodeId` |
| `select` | `node: J3GraphNode` |
| `hover` | `nodeId: J3GraphNodeId \| null` |
| `route-failed` | `linkIds: readonly (string \| number)[]` |
| `layout-error` | `error: unknown` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `fit` | — | `void` |
| `focus` | `index: number` | `void` |
| `pulse` | `linkId: string \| number, options?: J3GraphPulseOptions` | `boolean` |
| `zoomIn` | — | `void` |
| `zoomOut` | — | `void` |

| Exposed property | Access | Type |
| --- | --- | --- |
| `zoom` | `readonly property (not callable)` | `number` |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-data-rule`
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

- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
