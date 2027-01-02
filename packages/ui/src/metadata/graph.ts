import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Graph (C3 row 20) and J3NodeChip (C3 row 21) metadata from v1.38 graph.js.

/** Approved v5 role keys accepted by graph and node chip colour props. */
export const GRAPH_COLOR_ROLES = {
  accent: "var(--color-v5-accent)",
  active: "var(--color-v5-active)",
  bright: "var(--color-v5-bright)",
  heading: "var(--color-v5-heading)",
  text: "var(--color-v5-text)",
  rose: "var(--color-v5-rose)",
  muted: "var(--color-v5-muted)",
  subtle: "var(--color-v5-subtle)",
  edge: "var(--color-v5-edge)",
  line: "var(--color-v5-line)",
  primary: "var(--color-v5-primary)",
  control: "var(--color-v5-control)",
  danger: "var(--color-v5-danger)",
  gold: "var(--color-v5-gold)",
  warn: "var(--color-v5-status-warn)",
  green: "var(--color-v5-green)",
  ok: "var(--color-v5-status-ok)",
  string: "var(--color-v5-string)",
  violet: "var(--color-v5-violet)",
  ember: "var(--color-v5-ember)",
  sky: "var(--color-v5-sky)",
  info: "var(--color-v5-status-info)",
  working: "var(--color-v5-status-info)",
} as const;

export type J3GraphColorRole = keyof typeof GRAPH_COLOR_ROLES;

/** Direct runtime v5 token dependencies referenced in SVG/inline styles (machine-export generation). */
export const GRAPH_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-active",
  "--color-v5-bright",
  "--color-v5-canvas",
  "--color-v5-danger",
  "--color-v5-data-rule",
  "--color-v5-edge",
  "--color-v5-focus",
  "--color-v5-gold",
  "--color-v5-green",
  "--color-v5-heading",
  "--color-v5-hover",
  "--color-v5-line",
  "--color-v5-muted",
  "--color-v5-rose",
  "--color-v5-selected",
  "--color-v5-surface",
  "--color-v5-text",
  "--color-v5-violet",
  "--v5-motion-motion-regular",
] as const;

export const NODE_CHIP_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-active",
  "--color-v5-edge",
  "--color-v5-focus",
  "--color-v5-heading",
  "--color-v5-hover",
  "--color-v5-line",
  "--color-v5-message-own",
  "--color-v5-muted",
  "--color-v5-raised",
  "--color-v5-selected",
  "--color-v5-surface",
  "--color-v5-text",
] as const;

export type J3GraphDensity = "default" | "compact";
export type J3GraphNodeId = string | number;
export type J3GraphControls = boolean | "external";
export type J3GraphPulseKind = "fail" | "failed" | "error" | "question";

export interface J3GraphNode {
  readonly id?: J3GraphNodeId;
  readonly key?: J3GraphNodeId;
  readonly value?: J3GraphNodeId;
  readonly label?: string;
  readonly title?: string;
  readonly name?: string;
  readonly role?: string;
  readonly state?: string;
  readonly time?: string;
  readonly model?: string;
  readonly meta?: string;
  readonly counts?: string | number;
  readonly context?: string | number;
  readonly tokens?: string | number;
  readonly children?: readonly J3GraphNode[];
  readonly group?: J3GraphNodeId;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly color?: J3GraphColorRole | (string & {});
  readonly class?: string | readonly string[] | Record<string, boolean>;
}

export interface J3GraphLink {
  readonly id?: string | number;
  readonly from: J3GraphNodeId;
  readonly to: J3GraphNodeId;
  readonly label?: string;
  readonly color?: J3GraphColorRole | (string & {});
  readonly signalColor?: J3GraphColorRole | (string & {});
  readonly pulse?: boolean;
}

export interface J3GraphGroup {
  readonly id?: J3GraphNodeId;
  readonly key?: J3GraphNodeId;
  readonly value?: J3GraphNodeId;
  readonly label?: string;
  readonly title?: string;
  readonly name?: string;
  readonly parent?: J3GraphNodeId | null;
  readonly nodes?: readonly J3GraphNodeId[];
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly color?: J3GraphColorRole | (string & {});
}

export interface J3GraphLegendItem {
  readonly state?: string;
  readonly label?: string;
  readonly title?: string;
  readonly name?: string;
  readonly color?: J3GraphColorRole | (string & {});
}

export interface J3GraphLayoutPlacement {
  readonly id?: J3GraphNodeId;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
}

export interface J3GraphLayoutInput {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly J3GraphNode[];
  readonly groups: readonly J3GraphGroup[];
  readonly measure: (id: J3GraphNodeId) => number | undefined;
}

export interface J3GraphLayoutResult {
  readonly nodes?: readonly J3GraphLayoutPlacement[];
  readonly groups?: readonly J3GraphLayoutPlacement[];
}

export type J3GraphLayoutFn = (input: J3GraphLayoutInput) => J3GraphLayoutResult | null | undefined;
export type J3GraphLayout = "auto" | "fixed" | J3GraphLayoutFn;

export interface J3GraphPulseOptions {
  readonly color?: J3GraphColorRole | (string & {});
  readonly kind?: J3GraphPulseKind;
  readonly loop?: boolean;
  readonly dist?: number;
}

export interface J3NodeChipProps {
  /** Primary display name when title is omitted. */
  label?: string;
  /** Node heading; takes precedence over label. */
  title?: string;
  /** Role string combined with model when meta is not explicitly passed. */
  role?: string;
  /** Semantic status state passed to J3Status (defaults to "unknown"). */
  state?: string;
  /** Short timestamp displayed beside state or metadata. */
  time?: string;
  /** Model label combined with role when meta is not explicitly passed. */
  model?: string;
  /** Secondary metadata line overriding role and model. */
  meta?: string;
  /** Optional count summary formatted with tabular figures. */
  counts?: string | number;
  /** Real context usage shown only when provided (never invented). */
  context?: string | number;
  /** Real token usage shown only when provided (never invented). */
  tokens?: string | number;
  /** Marks the chip selected (aria-pressed="true"). */
  selected?: boolean;
  /** Layout density: "default" card or "compact" stacked lines with tooltip on truncation. */
  density?: J3GraphDensity;
  /** Optional identity colour: approved v5 role key, strict var(--color-v5-...) / var(--j3-...), or validated app identity colour literal. */
  color?: J3GraphColorRole | (string & {});
  selectable?: J3Selectable;
}

export interface J3NodeChipSlotProps {
  readonly node: J3NodeChipProps;
}

export interface J3NodeChipSlots {
  glyph?(props: J3NodeChipSlotProps): unknown;
  label?(props: J3NodeChipSlotProps): unknown;
  title?(props: J3NodeChipSlotProps): unknown;
  state?(props: J3NodeChipSlotProps): unknown;
  time?(props: J3NodeChipSlotProps): unknown;
  meta?(props: J3NodeChipSlotProps): unknown;
  counts?(props: J3NodeChipSlotProps): unknown;
}

export interface J3NodeChipEvents {
  select: [];
}

export interface J3GraphSlotProps {
  readonly node: J3GraphNode;
}

export interface J3GraphLegendSlotProps {
  readonly items: readonly J3GraphLegendItem[];
}

export interface J3GraphProps {
  /** Nodes rendered as J3NodeChip buttons on the graph plane. */
  nodes?: readonly J3GraphNode[];
  /** Directed links routed orthogonally with 8 px rounded bends and swept arrowheads. */
  links?: readonly J3GraphLink[];
  /** Optional grouping regions framing member nodes (supports one parent nesting level). */
  groups?: readonly J3GraphGroup[];
  /** Explicit legend entries; missing present node states are appended automatically. */
  legend?: readonly J3GraphLegendItem[];
  /** Selected node identifier (v-model). */
  modelValue?: J3GraphNodeId;
  /** Viewport height in pixels (default 400). */
  height?: number;
  /** Accessible name of the graph viewport region (default "Graph"). */
  label?: string;
  /** Density passed to regions and J3NodeChip cards ("default" or "compact"). */
  density?: J3GraphDensity;
  /** Node positioning mode: "auto", "fixed", or a custom layout function. */
  layout?: J3GraphLayout;
  /** Node identifiers to keep at full emphasis while dimming non-members. */
  highlight?: readonly J3GraphNodeId[];
  /** True shows built-in zoom/fit toolbar, "external" keeps pan/zoom interactive without toolbar, false leaves the map static. */
  controls?: J3GraphControls;
  /** Maximum indented child rows shown per node before "+N more" (default 3). */
  fleetLimit?: number;
  /** Render the whole graph as an indented list on narrow phone viewports (defaults to automatic when nodes have children). */
  phoneList?: boolean;
  selectable?: J3Selectable;
}

export interface J3GraphSlots {
  glyph?(props: J3GraphSlotProps): unknown;
  label?(props: J3GraphSlotProps): unknown;
  title?(props: J3GraphSlotProps): unknown;
  state?(props: J3GraphSlotProps): unknown;
  time?(props: J3GraphSlotProps): unknown;
  meta?(props: J3GraphSlotProps): unknown;
  counts?(props: J3GraphSlotProps): unknown;
  legend?(props: J3GraphLegendSlotProps): unknown;
}

export interface J3GraphEvents {
  "update:modelValue": [value: J3GraphNodeId];
  select: [node: J3GraphNode];
  hover: [nodeId: J3GraphNodeId | null];
  "route-failed": [linkIds: readonly (string | number)[]];
  "layout-error": [error: unknown];
}

export interface J3GraphMethods {
  fit(): void;
  focus(index: number): void;
  pulse(linkId: string | number, options?: J3GraphPulseOptions): boolean;
  /** Current viewport zoom scale (readonly exposed property for external toolbars). */
  readonly zoom: number;
  zoomIn(): void;
  zoomOut(): void;
}

export const nodeChipMetadata = {
  props: {
    label: { required: false, type: "string" },
    title: { required: false, type: "string" },
    role: { required: false, type: "string" },
    state: { required: false, type: "string" },
    time: { required: false, type: "string" },
    model: { required: false, type: "string" },
    meta: { required: false, type: "string" },
    counts: { required: false, type: "string | number" },
    context: { required: false, type: "string | number" },
    tokens: { required: false, type: "string | number" },
    selected: { required: false, type: "boolean", default: false },
    density: { required: false, type: '"default" | "compact"', default: "default" },
    color: { required: false, type: "J3GraphColorRole | string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    glyph: { props: ["props: J3NodeChipSlotProps"] },
    label: { props: ["props: J3NodeChipSlotProps"] },
    title: { props: ["props: J3NodeChipSlotProps"] },
    state: { props: ["props: J3NodeChipSlotProps"] },
    time: { props: ["props: J3NodeChipSlotProps"] },
    meta: { props: ["props: J3NodeChipSlotProps"] },
    counts: { props: ["props: J3NodeChipSlotProps"] },
  },
  events: {
    select: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3NodeChipProps, J3NodeChipSlots, J3NodeChipEvents>;

export const graphMetadata = {
  props: {
    nodes: { required: false, type: "readonly J3GraphNode[]" },
    links: { required: false, type: "readonly J3GraphLink[]" },
    groups: { required: false, type: "readonly J3GraphGroup[]" },
    legend: { required: false, type: "readonly J3GraphLegendItem[]" },
    modelValue: { required: false, type: "string | number" },
    height: { required: false, type: "number", default: 400 },
    label: { required: false, type: "string" },
    density: { required: false, type: '"default" | "compact"', default: "default" },
    layout: { required: false, type: '"auto" | "fixed" | J3GraphLayoutFn', default: "auto" },
    highlight: { required: false, type: "readonly (string | number)[]" },
    controls: { required: false, type: 'boolean | "external"', default: true },
    fleetLimit: { required: false, type: "number", default: 3 },
    phoneList: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    glyph: { props: ["props: J3GraphSlotProps"] },
    label: { props: ["props: J3GraphSlotProps"] },
    title: { props: ["props: J3GraphSlotProps"] },
    state: { props: ["props: J3GraphSlotProps"] },
    time: { props: ["props: J3GraphSlotProps"] },
    meta: { props: ["props: J3GraphSlotProps"] },
    counts: { props: ["props: J3GraphSlotProps"] },
    legend: { props: ["props: J3GraphLegendSlotProps"] },
  },
  events: {
    "update:modelValue": { payload: ["value: J3GraphNodeId"] },
    select: { payload: ["node: J3GraphNode"] },
    hover: { payload: ["nodeId: J3GraphNodeId | null"] },
    "route-failed": { payload: ["linkIds: readonly (string | number)[]"] },
    "layout-error": { payload: ["error: unknown"] },
  },
  methods: {
    fit: { parameters: [], returns: "void" },
    focus: { parameters: ["index: number"], returns: "void" },
    pulse: { parameters: ["linkId: string | number", "options?: J3GraphPulseOptions"], returns: "boolean" },
    zoom: { parameters: ["readonly property (not callable)"], returns: "number" },
    zoomIn: { parameters: [], returns: "void" },
    zoomOut: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3GraphProps, J3GraphSlots, J3GraphEvents, J3GraphMethods>;
