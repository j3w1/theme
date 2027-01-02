import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

export type J3HandoffStageId = string | number;
export type J3HandoffItemStatus = "passed" | "dropped" | "flagged";
export type J3HandoffViewMode = "relay" | "table";

export interface J3HandoffStage {
  /** Stable identifier referenced by handoff from/to fields. */
  readonly id: J3HandoffStageId;
  /** Visible agent or stage name. */
  readonly label: string;
  /** Optional role or model subtitle. Omitted or empty renders as "Not recorded". */
  readonly role?: string | null;
  /** Optional J3Status state key (e.g. "ok", "working", "needs-you", "error"). */
  readonly state?: J3StatusState | null;
  /** Optional timestamp or duration. Omitted or empty renders as "Not recorded". */
  readonly time?: string | null;
  /** Optional one-line summary of the stage's work. */
  readonly summary?: string | null;
}

export interface J3HandoffItem {
  /** Optional stable identifier within the handoff. */
  readonly id?: string | number;
  /** Name of the context item, artifact or field being handed off. */
  readonly label: string;
  /** Outcome at this handoff: "passed", "dropped" or "flagged". */
  readonly status: J3HandoffItemStatus;
  /** Value carried or left behind. Omitted or empty renders as "Not recorded". */
  readonly value?: string | number | null;
  /** Explanation for a dropped or flagged item. Omitted or empty renders as "Not recorded". */
  readonly reason?: string | null;
  /** Optional short category label (e.g. "file", "constraint", "decision"). */
  readonly kind?: string | null;
}

export interface J3HandoffStep {
  /** Optional stable identifier for selecting this handoff. */
  readonly id?: string | number;
  /** Stage id handing off work. */
  readonly from: J3HandoffStageId;
  /** Stage id receiving work. */
  readonly to: J3HandoffStageId;
  /** Optional short title for the handoff. Defaults to "From → To". */
  readonly label?: string | null;
  /** Optional J3Status state key for the handoff itself. */
  readonly state?: J3StatusState | null;
  /** Optional timestamp or transfer duration. Omitted or empty renders as "Not recorded". */
  readonly time?: string | null;
  /** Shows a subtle moving signal along the curved connector (static under reduced motion). */
  readonly live?: boolean;
  /** Items passed along, dropped or flagged at this handoff. */
  readonly items?: readonly J3HandoffItem[];
}

export type J3HandoffSelection =
  | { readonly kind: "stage"; readonly id: J3HandoffStageId }
  | { readonly kind: "handoff"; readonly id: string | number };

export interface J3HandoffProps {
  /** Accessible name and heading for the handoff view. */
  label?: string;
  /** Ordered agent stages participating in the relay. */
  stages?: readonly J3HandoffStage[];
  /** Handoffs connecting stages, each listing passed, dropped and flagged items. */
  handoffs?: readonly J3HandoffStep[];
  /** Selected stage or handoff id (v-model). */
  modelValue?: string | number | null;
  /** Presentation mode: "relay" (curved connectors and cards) or "table" (structured table fallback). */
  view?: J3HandoffViewMode;
  /** Explicit wording shown whenever a value is not recorded. Defaults to "Not recorded". */
  notRecordedLabel?: string;
  /** Message shown when no stages are provided. */
  emptyMessage?: string;
  selectable?: J3Selectable;
}

export interface J3HandoffEvents {
  "update:modelValue": [id: string | number | null];
  "update:view": [view: J3HandoffViewMode];
  select: [selection: J3HandoffSelection];
}

export interface J3HandoffMethods {
  focus(): void;
  setView(view: J3HandoffViewMode): void;
}

export interface J3HandoffSlots {
  actions?(): unknown;
  empty?(): unknown;
}

export const HANDOFF_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-active",
  "--color-v5-bright",
  "--color-v5-canvas",
  "--color-v5-danger",
  "--color-v5-data-rule",
  "--color-v5-focus",
  "--color-v5-hairline",
  "--color-v5-heading",
  "--color-v5-hover",
  "--color-v5-item-title",
  "--color-v5-line",
  "--color-v5-muted",
  "--color-v5-selected",
  "--color-v5-status-danger",
  "--color-v5-status-ok",
  "--color-v5-status-warn",
  "--color-v5-structure",
  "--color-v5-subtle",
  "--color-v5-surface",
  "--color-v5-text",
  "--color-v5-zebra",
  "--v5-motion-motion-fast",
  "--v5-motion-motion-ease",
  "--v5-motion-progress-slide",
  "--v5-size-hair",
  "--v5-size-space-2",
  "--v5-size-space-4",
  "--v5-size-space-6",
  "--v5-size-space-8",
  "--v5-size-space-12",
  "--v5-type-font-caption",
  "--v5-type-font-panel",
  "--v5-type-font-ui",
  "--v5-type-leading-ui",
  "--v5-type-mono",
] as const;

export const handoffDefaults = {
  label: "Agent handoff",
  stages: undefined,
  handoffs: undefined,
  modelValue: undefined,
  view: undefined,
  notRecordedLabel: "Not recorded",
  emptyMessage: "No stages recorded.",
  selectable: undefined,
} as const satisfies Partial<J3HandoffProps>;

export const handoffMetadata = {
  props: {
    label: { required: false, type: "string", default: handoffDefaults.label },
    stages: { required: false, type: "readonly J3HandoffStage[]" },
    handoffs: { required: false, type: "readonly J3HandoffStep[]" },
    modelValue: { required: false, type: "string | number | null" },
    view: { required: false, type: '"relay" | "table"' },
    notRecordedLabel: { required: false, type: "string", default: handoffDefaults.notRecordedLabel },
    emptyMessage: { required: false, type: "string", default: handoffDefaults.emptyMessage },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    actions: { props: [] },
    empty: { props: [] },
  },
  events: {
    "update:modelValue": { payload: ["id: string | number | null"] },
    "update:view": { payload: ["view: J3HandoffViewMode"] },
    select: { payload: ["selection: J3HandoffSelection"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
    setView: { parameters: ['view: "relay" | "table"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3HandoffProps, J3HandoffSlots, J3HandoffEvents, J3HandoffMethods>;
