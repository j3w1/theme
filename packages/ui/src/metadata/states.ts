import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { STATUS_STATES, type J3StatusState, type J3StatusTone } from "./display.ts";

// J3EmptyState, J3ErrorState and J3WaitState: feedback state blocks and inline notices
// from the frozen v1.38 kit (layout.js feedback() and parts.js actionContent/tone/status).

const STATE_TYPE = '"online" | "away" | "busy" | "offline" | "working" | "review" | "ok" | "success" | "failed" | "error" | "waiting" | "idle" | "queued" | "unknown" | "absent" | "warning" | "info" | "warn" | "fail" | "down"';

export interface J3StateBaseProps {
  /** Short heading naming the empty, error or waiting condition. */
  title?: string;
  /** Supporting sentence shown under the title; replaced by the default slot when provided. */
  message?: string;
  /** Status state determining the tone and (for status-chip layouts) the status glyph. */
  state?: J3StatusState;
  /** Renders the compact single-row inline form instead of the block card. */
  inline?: boolean;
  /** Shows a Dismiss button that emits close. */
  closable?: boolean;
  /** Optional technical details revealed through the component's details toggle. */
  details?: string;
  /** Shows a Retry button that emits retry. */
  retry?: boolean;
  selectable?: J3Selectable;
}

export type J3EmptyStateProps = J3StateBaseProps;
export type J3ErrorStateProps = J3StateBaseProps;
export type J3WaitStateProps = J3StateBaseProps;

export interface J3StateSlots {
  default?(): unknown;
  actions?(): unknown;
}

export interface J3StateEvents {
  close: [];
  retry: [];
}

export const emptyStateDefaults = {
  title: undefined,
  message: undefined,
  state: "idle",
  inline: false,
  closable: false,
  details: undefined,
  retry: false,
  selectable: undefined,
} as const satisfies Partial<J3EmptyStateProps>;

export const errorStateDefaults = {
  title: undefined,
  message: undefined,
  state: "error",
  inline: false,
  closable: false,
  details: undefined,
  retry: false,
  selectable: undefined,
} as const satisfies Partial<J3ErrorStateProps>;

export const waitStateDefaults = {
  title: undefined,
  message: undefined,
  state: "queued",
  inline: false,
  closable: false,
  details: undefined,
  retry: false,
  selectable: undefined,
} as const satisfies Partial<J3WaitStateProps>;

export const ERROR_FALLBACK_TITLE = "Couldn’t finish";

const makeStateMetadata = (stateDefault: J3StatusState) => ({
  props: {
    title: { required: false, type: "string" },
    message: { required: false, type: "string" },
    state: { required: false, type: STATE_TYPE, default: stateDefault },
    inline: { required: false, type: "boolean", default: false },
    closable: { required: false, type: "boolean", default: false },
    details: { required: false, type: "string" },
    retry: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
  },
  events: {
    close: { payload: [] },
    retry: { payload: [] },
  },
  methods: {},
}) satisfies ComponentMetadata<J3StateBaseProps, J3StateSlots, J3StateEvents>;

export const emptyStateMetadata = makeStateMetadata(emptyStateDefaults.state);
export const errorStateMetadata = makeStateMetadata(errorStateDefaults.state);
export const waitStateMetadata = makeStateMetadata(waitStateDefaults.state);

type StateTone = Exclude<J3StatusTone, "violet" | "bright">;
const ALIASES: Partial<Record<string, keyof typeof STATUS_STATES>> = { warn: "warning", fail: "failed", down: "failed" };

/** Resolves a state name to its v1.38 status tone (parts.js tone). */
export function stateTone(state: string | undefined, fallback: J3StatusState): StateTone {
  const raw = state || fallback;
  const named = ALIASES[raw] ?? raw;
  return Object.hasOwn(STATUS_STATES, named) ? STATUS_STATES[named as keyof typeof STATUS_STATES][2] : "quiet";
}

/** ARIA live-region role for a resolved tone (layout.js:68: danger is alert, others status). */
export function stateRole(tone: StateTone): "alert" | "status" {
  return tone === "danger" ? "alert" : "status";
}
