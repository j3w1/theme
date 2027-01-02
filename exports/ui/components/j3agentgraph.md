# @j3w1/ui 5.8.1 — J3AgentGraph

Theme 5.8.1 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3agentgraph/)

Show live agents and the tools they call, with Needs you and Failed flagged at once.

## Example

```vue
<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import {
  J3AgentGraph,
  J3Button,
  J3Cluster,
  J3Stack,
  J3Text,
  type J3AgentGraphAgent,
  type J3AgentGraphCall,
  type J3AgentGraphMethods,
  type J3AgentGraphTool,
} from "@j3w1/ui";

const graph = useTemplateRef<J3AgentGraphMethods>("graph");
const selected = ref<string | undefined>("lead");
const note = ref("Click Pulse call or Pulse answer to trace live tool traffic.");

const agents: J3AgentGraphAgent[] = [
  { id: "director", name: "Director", role: "Director", model: "opus-5-5", state: "working", updatedAt: "16:18" },
  { id: "lead", name: "Theme lead", role: "Lead", model: "opus-5-5", state: "working", parentId: "director", updatedAt: "16:17" },
  { id: "coord", name: "#1184 Graph", role: "Coordinator", model: "gemini-4-neon", state: "needs-you", parentId: "director", updatedAt: "16:16", attentionReason: "Approve visual review" },
  { id: "scout", name: "Browser scout", role: "Scout", state: "failed", parentId: "director", attentionReason: "Timeout on 412 px capture" },
];

const tools: J3AgentGraphTool[] = [
  { id: "git", name: "Git CLI", kind: "cli", state: "ok", endpoint: "local" },
  { id: "browser", name: "Chromium", kind: "browser", state: "failed", endpoint: "ci-runner" },
  { id: "github", name: "GitHub API", kind: "api", state: "working", endpoint: "api.github.com" },
];

const calls: J3AgentGraphCall[] = [
  { id: "c-lead-git", agentId: "lead", toolId: "git", label: "diff", direction: "call", state: "calling", durationMs: 42, timestamp: "16:17" },
  { id: "c-lead-gh", agentId: "lead", toolId: "github", label: "PR checks", direction: "answer", state: "answering", durationMs: 185, timestamp: "16:18" },
  { id: "c-coord-gh", agentId: "coord", toolId: "github", label: "review card", direction: "call", state: "needs-you", timestamp: "16:16" },
  { id: "c-scout-br", agentId: "scout", toolId: "browser", label: "screenshot", direction: "call", state: "failed", durationMs: 30000 },
];

function sendPulse(direction: "call" | "answer"): void {
  const sent = graph.value?.pulseCall("c-lead-git", {
    direction,
    state: direction === "answer" ? "answering" : "calling",
  });
  note.value = sent ? `Sent ${direction} pulse on Git CLI.` : "Reduced motion active; edges stay steady.";
}
</script>

<template>
  <J3Stack>
    <J3AgentGraph
      ref="graph"
      v-model="selected"
      :agents="agents"
      :tools="tools"
      :calls="calls"
      :height="440"
    />
    <J3Cluster>
      <J3Button size="sm" @click="sendPulse('call')">Pulse call</J3Button>
      <J3Button size="sm" @click="sendPulse('answer')">Pulse answer</J3Button>
      <J3Text :text="note" />
    </J3Cluster>
  </J3Stack>
</template>
```

## Usage

Pass recorded agents, tools and calls. Leave unrecorded fields unset so the component states Not recorded instead of inventing values. Switch density to auto (default) to keep 30 agents readable.

### Do and don't

- Do: Flag Needs you and Failed agents at the top so people spot blockers immediately.
- Do: Leave missing model, role, timestamp or duration fields unset so they display as Not recorded.
- Don't: Do not invent placeholder timestamps, durations or model names when telemetry is missing.

### On phones

Flagged chips wrap cleanly above the canvas. Switch to Table view for full-width keyboard and touch scanning.

### Anatomy

1. A summary bar counts agents, tools, Needs you, Failed and Working states alongside filter and Graph/Table switches.
2. A Flagged now strip lists Needs you and Failed agents for one-click or keyboard jump.
3. The canvas reuses J3Graph with shared curved trunks, live call/answer pulses, and a Tools tier; Table view renders the full accessible fallback.

## States

- Supports live pulsing calls, Needs you and Failed attention states, unrecorded fields, reduced motion, Table fallback and empty state.

## Keyboard

Tab moves in source order through the filter segmented control (All, Attention, Live), the View mode segmented control (Graph, Table), any Flagged now jump buttons for Needs you and Failed agents, the J3Graph controls and nodes (or the scrollable Table fallback and its selectable agent and tool buttons), and the Clear / Show in graph buttons in the selection details bar. Arrow keys navigate inside segmented controls and across J3Graph nodes; Enter and Space select nodes and activate jump buttons. Every interactive control draws a 1 px solid v5 focus ring on keyboard focus only.

## Accessibility

Composes J3Graph (reusing shared curved trunks, live call/answer pulses and reduced-motion stillness), J3Status, J3Segmented and J3Button with a complete semantic HTML table fallback (Agents and tool calls, plus Tools). Needs you and Failed agents are counted in the header and listed in a named Flagged now region for immediate focus. Missing fields (role, model, state, updatedAt, duration, direction, kind, endpoint) render explicitly as Not recorded (customisable via notRecordedLabel) and are never invented. Density defaults to auto, switching to compact from 12 agents so 30 agents remain readable. Selection updates a polite aria-live details region. Under prefers-reduced-motion: reduce or [data-j3-motion="reduce"], live pulses stop and active edges remain steady bright lines. Selection follows the provider and defaults to on for content.

## Focus ring

- Filter agents segmented control: 1 px solid v5 focus red, 1 px inside its edge.
- View mode segmented control: 1 px solid v5 focus red, 1 px inside its edge.
- Flagged attention jump button: 1 px solid v5 focus red, 1 px inside its edge.
- Table fallback scroll container: 1 px solid v5 focus red, 1 px inside its edge.
- Table fallback agent or tool button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `agents` | `readonly J3AgentGraphAgent[]` | No | — | Agents shown in the graph and table fallback. Missing fields render as Not recorded. |
| `tools` | `readonly J3AgentGraphTool[]` | No | — | Tools called by agents, grouped in the Tools tier. |
| `calls` | `readonly J3AgentGraphCall[]` | No | — | Directed tool calls from agents to tools. Active calls pulse along the curved connector. |
| `groups` | `readonly J3AgentGraphGroup[]` | No | — | Optional agent team groups. |
| `modelValue` | `string` | No | — | Currently selected agent or tool id. |
| `view` | `"graph" \| "list"` | No | `"graph"` | Active view: graph or list (table fallback). |
| `filter` | `"all" \| "attention" \| "active"` | No | `"all"` | Active filter: all, attention (Needs you and Failed), or active calls. |
| `height` | `number` | No | `480` | Height of the visible area in pixels. |
| `label` | `string` | No | `"Live agent graph"` | Visible or accessible name of the control. |
| `density` | `"auto" \| "default" \| "compact"` | No | `"auto"` | Card density: auto switches to compact from 12 agents so 30 agents stay readable. |
| `notRecordedLabel` | `string` | No | `"Not recorded"` | Text shown whenever a value is not recorded (default Not recorded). |
| `controls` | `boolean \| "external"` | No | `true` | Pan and zoom controls forwarded to J3Graph. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| undefined` | Write the new value to modelValue. |
| `update:view` | `value: J3AgentGraphView` | — |
| `update:filter` | `value: J3AgentGraphFilter` | — |
| `select` | `selection: J3AgentGraphSelection` | Emits the selected agent or tool record. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `fit` | — | `void` | Fits the full agent graph into the viewport. |
| `focusNode` | `id: string` | `boolean` | Selects and focuses a node by id in the graph or table. |
| `pulseCall` | `callId: string, options?: J3AgentGraphPulseOptions` | `boolean` | Triggers a one-shot call or answer pulse along a recorded call connector. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-status-attention`
- `--color-v5-status-danger`
- `--color-v5-status-info`
- `--color-v5-status-ok`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-surface`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Table](https://j3w1.github.io/theme/components/j3table/)
