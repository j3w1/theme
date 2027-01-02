import type { J3GraphGroup, J3GraphLink, J3GraphNode } from "@j3w1/ui";

/** Top-down 30-agent fleet map: opened lead on top, orchestrators in a row, each orchestrator's workers indented below on one thin left line. */
export const nodes: readonly J3GraphNode[] = [
  // Row 0: opened lead at the top — nothing sits above it
  {
    id: "ld-theme",
    label: "theme lead",
    role: "lead",
    color: "accent",
    state: "working",
    meta: "Coordinating UI fleet · #1177",
    context: 38,
    tokens: "41.2k",
    x: 492,
    y: 12,
    width: 276,
  },

  // Row 1: orchestrators fed by one shared trunk from the opened lead, each with its worker fleet below
  {
    id: "co-1177",
    label: "#1177 Fleet map",
    role: "orchestrator",
    color: "gold",
    state: "working",
    meta: "Building top-down fleet view",
    context: 44,
    tokens: "18.6k",
    x: 16,
    y: 120,
    width: 292,
    children: [
      { id: "wk-1177-1", label: "Node chip card", role: "builder", color: "green", state: "working", meta: "Quiet border and role icon", context: 31, tokens: "9.4k" },
      { id: "wk-1177-2", label: "Fleet spine", role: "builder", color: "green", state: "working", meta: "Indented worker list and +N more", context: 27, tokens: "7.8k" },
      { id: "wk-1177-3", label: "Phone list", role: "reviewer", color: "violet", state: "review", meta: "Checking 412 px reflow", tokens: "4.1k" },
      { id: "wk-1177-4", label: "Shared clock", role: "builder", color: "green", state: "ok", meta: "Synced working dot timeline" },
      { id: "wk-1177-5", label: "Handoff pulse", role: "scout", color: "bright", state: "ok", meta: "Verified one-shot comet" },
      { id: "wk-1177-6", label: "Forced colours", role: "reviewer", color: "violet", state: "queued", meta: "Queued for high-contrast pass" },
      { id: "wk-1177-7", label: "Reduced motion", role: "scout", color: "bright", state: "ok", meta: "Confirmed still spinners" },
      { id: "wk-1177-8", label: "Docs exports", role: "designer", color: "rose", state: "idle", meta: "Waiting on regenerated briefs" },
    ],
  },
  {
    id: "co-1182",
    label: "#1182 Flame graph",
    role: "orchestrator",
    color: "violet",
    state: "working",
    meta: "Sampling worker span timings",
    context: 29,
    tokens: "11.4k",
    x: 328,
    y: 120,
    width: 292,
    children: [
      { id: "wk-1182-1", label: "Span parser", role: "builder", color: "green", state: "working", meta: "Grouping parallel tool calls", context: 52, tokens: "14.2k" },
      { id: "wk-1182-2", label: "Cost rollup", role: "analyst", color: "gold", state: "needs-you", meta: "Confirming currency unit" },
      { id: "wk-1182-3", label: "Timeline scale", role: "designer", color: "rose", state: "ok", meta: "Aligned tabular ms ticks" },
      { id: "wk-1182-4", label: "Keyboard focus", role: "reviewer", color: "violet", state: "queued", meta: "Awaiting bar roving tabindex" },
      { id: "wk-1182-5", label: "Empty spans", role: "scout", color: "bright", state: "ok", meta: "Checked zero-duration edge case" },
      { id: "wk-1182-6", label: "SSR fixture", role: "builder", color: "green", state: "ok", meta: "Matched server markup" },
    ],
  },
  {
    id: "co-1183",
    label: "#1183 Handoff view",
    role: "orchestrator",
    color: "green",
    state: "review",
    meta: "Reviewing payload diff cards",
    x: 640,
    y: 120,
    width: 292,
    children: [
      { id: "wk-1183-1", label: "Payload diff", role: "builder", color: "green", state: "ok", meta: "Trimmed unchanged keys", context: 19, tokens: "6.3k" },
      { id: "wk-1183-2", label: "Review pass", role: "reviewer", color: "violet", state: "working", meta: "Checking a11y contrast", context: 22, tokens: "5.0k" },
      { id: "wk-1183-3", label: "Long tokens", role: "scout", color: "bright", state: "failed", meta: "Overflow on narrow drawer" },
      { id: "wk-1183-4", label: "Retry fixture", role: "builder", color: "green", state: "queued", meta: "Waiting on overflow fix" },
      { id: "wk-1183-5", label: "Brief copy", role: "designer", color: "rose", state: "ok", meta: "Updated usage notes" },
      { id: "wk-1183-6", label: "Contract test", role: "reviewer", color: "violet", state: "ok", meta: "Verified emitted payloads" },
    ],
  },
  {
    id: "co-1185",
    label: "#1185 Mobile zoom",
    role: "orchestrator",
    color: "bright",
    state: "queued",
    meta: "Queued behind fleet merge",
    x: 952,
    y: 120,
    width: 292,
    children: [
      { id: "wk-1185-1", label: "Initial scale", role: "scout", color: "bright", state: "ok", meta: "Measured 412 px root fit" },
      { id: "wk-1185-2", label: "Touch pan", role: "builder", color: "green", state: "queued", meta: "Preserving one-finger scroll" },
      { id: "wk-1185-3", label: "Root anchor", role: "designer", color: "rose", state: "idle", meta: "Keeping lead in first view" },
      { id: "wk-1185-4", label: "Pinch bounds", role: "reviewer", color: "violet", state: "idle", meta: "Waiting on branch open" },
      { id: "wk-1185-5", label: "Narrow spec", role: "scout", color: "bright", state: "idle", meta: "Drafted Playwright cases" },
    ],
  },
];

export const links: readonly J3GraphLink[] = [
  { id: "handoff-1177", from: "ld-theme", to: "co-1177" },
  { id: "handoff-1182", from: "ld-theme", to: "co-1182" },
  { id: "handoff-1183", from: "ld-theme", to: "co-1183" },
  { id: "handoff-1185", from: "ld-theme", to: "co-1185" },
];

export const groups: readonly J3GraphGroup[] = [];
