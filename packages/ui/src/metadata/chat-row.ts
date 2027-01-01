import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

// J3ChatRow metadata and TypeScript contracts from v1.38 chat-i6.js.

const STATUS_STATE_TYPE =
  '"online" | "away" | "busy" | "offline" | "working" | "review" | "ok" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "warn" | "fail" | "down" | "info"';

export type J3ChatRowMedia = "photo" | "video" | "sticker" | "voice" | "document" | "link";

export type J3ChatRowDelivery = "sending" | "sent" | "delivered" | "read";

export interface J3ChatRowProps {
  /** Search query highlighted across name, sender and preview text. */
  query?: string;
  /** Conversation or contact display name. */
  name?: string;
  /** Shared row API alias for name. */
  title?: string;
  /** Image URL for the 40 px circular avatar; omitted renders initials in a per-sender hue. */
  avatar?: string;
  /** Formatted timestamp shown top-right (accent red and bold while unread). */
  time?: string;
  /** Latest message preview text. */
  preview?: string;
  /** Shared row API alias for preview. */
  detail?: string;
  /** Shared row API alias for preview. */
  meta?: string;
  /** Group sender prefix shown before the preview text. */
  sender?: string;
  /** Media attachment indicator icon and fallback label when preview is empty. */
  media?: J3ChatRowMedia;
  /** Marks the previewed message as sent by the current user, enabling delivery ticks. */
  own?: boolean;
  /** Delivery tick state shown before the preview when own is true. */
  delivery?: J3ChatRowDelivery;
  /** Unread indicator flag; a positive count also implies unread. */
  unread?: boolean;
  /** Unread message count pill (or archived chat count when archived is true; values above 99 show 99+). */
  count?: number;
  /** Shows the muted notification icon with a themed tooltip. */
  muted?: boolean;
  /** Shows the pinned conversation icon with a themed tooltip. */
  pinned?: boolean;
  /** Replaces the preview with three pulsing typing dots and green "typing" text. */
  typing?: boolean;
  /** Marks the row as the active/selected conversation (aria-current="true"). */
  selected?: boolean;
  /** Shared row API alias for selected. */
  active?: boolean;
  /** Safe destination URL validated through row-url linkAttrs; refused or disabled URLs render a button. */
  href?: string;
  /** Disables the row (38% opacity, inert, aria-disabled, no href, no hover lift). */
  disabled?: boolean;
  /** Compact 48 px archived-conversations header row variant. */
  archived?: boolean;
  /** Optional trailing scalar value (shared row API). */
  value?: string | number;
  /** Optional trailing J3Status state (shared row API). */
  state?: J3StatusState;
  /** Shared row API flag; J3ChatRow is always a single full-row interactive target. */
  interactive?: boolean;
  selectable?: J3Selectable;
}

export interface J3ChatRowSlots {
  leading?(): unknown;
  default?(): unknown;
  meta?(): unknown;
  trailing?(): unknown;
  actions?(): unknown;
}

export interface J3ChatRowEvents {
  select: [];
  activate: [];
}

export const chatRowDefaults = {
  query: undefined,
  name: undefined,
  title: undefined,
  avatar: undefined,
  time: undefined,
  preview: undefined,
  detail: undefined,
  meta: undefined,
  sender: undefined,
  media: undefined,
  own: false,
  delivery: undefined,
  unread: false,
  count: undefined,
  muted: false,
  pinned: false,
  typing: false,
  selected: false,
  active: false,
  href: undefined,
  disabled: false,
  archived: false,
  value: undefined,
  state: undefined,
  interactive: false,
  selectable: undefined,
} as const satisfies Partial<J3ChatRowProps>;

export const chatRowMetadata = {
  props: {
    query: { required: false, type: "string" },
    name: { required: false, type: "string" },
    title: { required: false, type: "string" },
    avatar: { required: false, type: "string" },
    time: { required: false, type: "string" },
    preview: { required: false, type: "string" },
    detail: { required: false, type: "string" },
    meta: { required: false, type: "string" },
    sender: { required: false, type: "string" },
    media: { required: false, type: '"photo" | "video" | "sticker" | "voice" | "document" | "link"' },
    own: { required: false, type: "boolean", default: false },
    delivery: { required: false, type: '"sending" | "sent" | "delivered" | "read"' },
    unread: { required: false, type: "boolean", default: false },
    count: { required: false, type: "number" },
    muted: { required: false, type: "boolean", default: false },
    pinned: { required: false, type: "boolean", default: false },
    typing: { required: false, type: "boolean", default: false },
    selected: { required: false, type: "boolean", default: false },
    active: { required: false, type: "boolean", default: false },
    href: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: false },
    archived: { required: false, type: "boolean", default: false },
    value: { required: false, type: "string | number" },
    state: { required: false, type: STATUS_STATE_TYPE },
    interactive: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    leading: { props: [] },
    default: { props: [] },
    meta: { props: [] },
    trailing: { props: [] },
    actions: { props: [] },
  },
  events: {
    select: { payload: [] },
    activate: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ChatRowProps, J3ChatRowSlots, J3ChatRowEvents>;
