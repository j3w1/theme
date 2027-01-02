import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { baseStatusTone, STATUS_STATES, type J3BaseStatusTone, type J3StatusState } from "./display.ts";

// J3Alert, J3Banner and J3Toast: notice messages from the frozen v1.38 kit
// (layout.js feedback() and parts.js tone/glyphs).
// Auto-dismiss duration is intentionally on J3Toast only: J3Alert and J3Banner are persistent in-flow notices
// dismissed via closable or when the condition clears (WCAG 2.2.1 Timing Adjustable, #1149).

const MESSAGE_STATE_TYPE = '"online" | "away" | "busy" | "offline" | "working" | "review" | "merged" | "ok" | "success" | "failed" | "error" | "waiting" | "needs-you" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "info" | "warn" | "fail" | "down" | "danger"';

export type J3MessageState = J3StatusState | "danger";
export type J3MessageTone = J3BaseStatusTone;
export type J3MessageIconName = "note" | "check" | "warning" | "close";

export interface J3MessageBaseProps {
  /** Short bold heading (regular weight on J3Toast) shown beside the tone icon. */
  title?: string;
  /** Supporting body copy in v5 rose; replaced by the default slot when provided. */
  message?: string;
  /** Semantic state determining the notice hue, icon glyph and ARIA live-region role. */
  state?: J3MessageState;
  /** Shows a tertiary Dismiss icon button that emits close. */
  closable?: boolean;
  /** Optional technical details revealed through a private inline disclosure toggle. */
  details?: string;
  /** Shows a Retry button that emits retry. */
  retry?: boolean;
  /** Renders the compact inline padding and horizontal copy layout. */
  inline?: boolean;
  selectable?: J3Selectable;
}

export type J3AlertProps = J3MessageBaseProps;
export interface J3BannerProps extends J3MessageBaseProps {
  /** Layers the banner above a positioned container (such as a frame or picture) so showing or hiding it moves nothing (default false). */
  overlay?: boolean;
}

export interface J3ToastProps extends J3MessageBaseProps {
  /** Auto-dismiss delay in milliseconds; emits close when elapsed (client-only, positive finite values). */
  duration?: number;
  /** Finite progress percentage (0-100); activates busy toast layout with J3LoadingIndicator and a 2 px J3Progress bar. */
  progress?: number;
  /** Floats the toast above the viewport corner so showing or hiding it moves no page content (default false). */
  floating?: boolean;
}

export interface J3MessageSlots {
  default?(): unknown;
  actions?(): unknown;
}

export interface J3MessageEvents {
  close: [];
  retry: [];
}

export const alertDefaults = {
  title: undefined,
  message: undefined,
  state: "info",
  closable: false,
  details: undefined,
  retry: false,
  inline: false,
  selectable: undefined,
} as const satisfies Partial<J3AlertProps>;

export const bannerDefaults = {
  title: undefined,
  message: undefined,
  state: "info",
  closable: false,
  details: undefined,
  retry: false,
  inline: false,
  overlay: false,
  selectable: undefined,
} as const satisfies Partial<J3BannerProps>;

export const toastDefaults = {
  title: undefined,
  message: undefined,
  state: "info",
  closable: false,
  details: undefined,
  retry: false,
  inline: false,
  duration: undefined,
  progress: undefined,
  floating: false,
  selectable: undefined,
} as const satisfies Partial<J3ToastProps>;

const makeMessageMetadata = (stateDefault: J3MessageState) => ({
  props: {
    title: { required: false, type: "string" },
    message: { required: false, type: "string" },
    state: { required: false, type: MESSAGE_STATE_TYPE, default: stateDefault },
    closable: { required: false, type: "boolean", default: false },
    details: { required: false, type: "string" },
    retry: { required: false, type: "boolean", default: false },
    inline: { required: false, type: "boolean", default: false },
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
}) satisfies ComponentMetadata<J3MessageBaseProps, J3MessageSlots, J3MessageEvents>;

export const alertMetadata = makeMessageMetadata(alertDefaults.state);
export const bannerMetadata = {
  props: {
    ...makeMessageMetadata(bannerDefaults.state).props,
    overlay: { required: false, type: "boolean", default: false },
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
} satisfies ComponentMetadata<J3BannerProps, J3MessageSlots, J3MessageEvents>;
export const toastMetadata = {
  props: {
    ...makeMessageMetadata(toastDefaults.state).props,
    duration: { required: false, type: "number" },
    progress: { required: false, type: "number" },
    floating: { required: false, type: "boolean", default: false },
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
} satisfies ComponentMetadata<J3ToastProps, J3MessageSlots, J3MessageEvents>;

const ALIASES: Partial<Record<string, keyof typeof STATUS_STATES>> = {
  warn: "warning",
  fail: "failed",
  down: "failed",
  danger: "error",
};

/** Resolves a message state name to its v1.38 status tone (parts.js tone). */
export function messageTone(state: string | undefined, fallback: J3MessageState = "info"): J3MessageTone {
  const raw = state || fallback;
  const named = ALIASES[raw] ?? raw;
  return Object.hasOwn(STATUS_STATES, named) ? baseStatusTone(STATUS_STATES[named as keyof typeof STATUS_STATES][2]) : "quiet";
}

/** ARIA live-region role for a resolved notice tone (layout.js:68: danger is alert, others status). */
export function messageRole(tone: J3MessageTone): "alert" | "status" {
  return tone === "danger" ? "alert" : "status";
}

/** Leading 14 px J3Icon glyph for J3Alert, J3Banner and non-busy J3Toast (v1.38 layout.js:71). */
export function messageIcon(tone: J3MessageTone): J3MessageIconName {
  if (tone === "ok") return "check";
  if (tone === "warn") return "warning";
  if (tone === "danger") return "close";
  return "note";
}
