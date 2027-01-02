import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { STATUS_STATES, type J3StatusState, type J3StatusTone } from "./display.ts";

// J3EmptyState, J3ErrorState and J3WaitState: feedback state blocks and inline notices
// from the frozen v1.38 kit (layout.js feedback() and parts.js actionContent/tone/status).
// Auto-dismiss duration is intentionally omitted here: empty, error and wait states represent the current state of a
// view and stay visible until resolved or dismissed (use J3Toast for transient auto-dismissing notices; WCAG 2.2.1, #1149).

const STATE_TYPE = '"online" | "away" | "busy" | "offline" | "working" | "review" | "merged" | "ok" | "success" | "failed" | "error" | "waiting" | "needs-you" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "info" | "warn" | "fail" | "down"';

export interface J3StateBaseProps {
  /** Short heading naming the empty, error or waiting condition. */
  title?: string;
  /** Supporting sentence shown under the title (or as inline J3ErrorState's title fallback when title is omitted); replaced by the default slot when provided. */
  message?: string;
  /** Status state determining the tone and status glyph for status-chip layouts (inline J3EmptyState and J3WaitState); J3ErrorState always renders its danger warning icon and fixed danger visual tone in both block and inline layouts. */
  state?: J3StatusState;
  /** Renders the compact single-row inline form instead of the block card. */
  inline?: boolean;
  /** Shows a Dismiss button that emits close (inline J3EmptyState, block and inline J3ErrorState, and J3WaitState). */
  closable?: boolean;
  /** Optional technical details revealed through the component's details toggle (inline J3EmptyState, block J3ErrorState, and J3WaitState). */
  details?: string;
  /** Shows a Retry button that emits retry (inline J3EmptyState, block and inline J3ErrorState, and J3WaitState). */
  retry?: boolean;
  selectable?: J3Selectable;
}

export type J3EmptyStateProps = J3StateBaseProps;

export interface J3ErrorStateProps extends J3StateBaseProps {
  /** Acts as a client-side transparent Vue error boundary (onErrorCaptured): renders the default slot without error chrome until a descendant throws; during SSR, child errors propagate to the server error handler. */
  boundary?: boolean;
}

export type J3WaitStateProps = J3StateBaseProps;

export interface J3StateSlots {
  default?(): unknown;
  actions?(): unknown;
}

export interface J3StateEvents {
  close: [];
  retry: [];
}

export interface J3ErrorStateEvents extends J3StateEvents {
  error: [err: unknown];
}

export interface J3ErrorStateMethods {
  reset(): void;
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
  boundary: false,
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
export const errorStateMetadata = {
  props: {
    ...makeStateMetadata(errorStateDefaults.state).props,
    boundary: { required: false, type: "boolean", default: false },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
  },
  events: {
    close: { payload: [] },
    retry: { payload: [] },
    error: { payload: ["err: unknown"] },
  },
  methods: {
    reset: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3ErrorStateProps, J3StateSlots, J3ErrorStateEvents, J3ErrorStateMethods>;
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
