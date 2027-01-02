# @j3w1/ui 5.8.1 — J3AgentGraph brief

Theme 5.8.1 · Charts > Flows and pipelines

Import `J3AgentGraph` from `@j3w1/ui`.

Tab moves in source order through the filter segmented control (All, Attention, Live), the View mode segmented control (Graph, Table), any Flagged now jump buttons for Needs you and Failed agents, the J3Graph controls and nodes (or the scrollable Table fallback and its selectable agent and tool buttons), and the Clear / Show in graph buttons in the selection details bar. Arrow keys navigate inside segmented controls and across J3Graph nodes; Enter and Space select nodes and activate jump buttons. Every interactive control draws a 1 px solid v5 focus ring on keyboard focus only.

Composes J3Graph (reusing shared curved trunks, live call/answer pulses and reduced-motion stillness), J3Status, J3Segmented and J3Button with a complete semantic HTML table fallback (Agents and tool calls, plus Tools). Needs you and Failed agents are counted in the header and listed in a named Flagged now region for immediate focus. Missing fields (role, model, state, updatedAt, duration, direction, kind, endpoint) render explicitly as Not recorded (customisable via notRecordedLabel) and are never invented. Density defaults to auto, switching to compact from 12 agents so 30 agents remain readable. Selection updates a polite aria-live details region. Under prefers-reduced-motion: reduce or [data-j3-motion="reduce"], live pulses stop and active edges remain steady bright lines. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3agentgraph.md) · [JSON contract](../contracts/j3agentgraph.json) · [Documentation](https://j3w1.github.io/theme/components/j3agentgraph/)
