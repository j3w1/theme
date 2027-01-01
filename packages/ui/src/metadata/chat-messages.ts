import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

// J3MessageBubble and J3MessageList metadata and TypeScript contracts from v1.38 chat-i6.js.

export type J3MessagePosition = "single" | "first" | "middle" | "last";

export type J3MessageBubbleState =
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "edited"
  | "deleted"
  | "held"
  | "failed"
  | "unclear"
  | "marked"
  | "draft"
  | "stopped";

export interface J3MessageQuote {
  sender?: string;
  text?: string;
  image?: string;
}

export interface J3MessageLink {
  url: string;
  title?: string;
  description?: string;
  host?: string;
  image?: string;
}

export type J3MessageReaction =
  | string
  | {
      label?: string;
      title?: string;
      name?: string;
      count?: number;
    };

export type J3MessageId = string | number;

export interface J3MessageBubbleProps {
  /** Message body text (renders in Inter sans). */
  text?: string;
  /** Marks the message as sent by the current user (right-aligned, own surface). */
  own?: boolean;
  /** Sender display name (shown on incoming first/single bubbles). */
  sender?: string;
  /** Secondary sender note (such as a phone number for an unknown contact). */
  senderNote?: string;
  /** Optional explicit CSS colour override for the sender name. */
  senderColor?: string;
  /** Formatted timestamp shown in the bubble footer. */
  time?: string;
  /** Delivery, edit, deletion or review state. */
  state?: J3MessageBubbleState;
  /** Single attached image source. */
  image?: string;
  /** Multiple attached image sources (rendered in a 2 x 2 grid with +N overflow). */
  images?: readonly string[];
  /** Alias for images carrying attached media sources. */
  media?: readonly string[];
  /** Alternative text for attached media images. */
  alt?: string;
  /** Translated message text shown beneath the original body. */
  translation?: string;
  /** BCP 47 language tag for the original message text. */
  lang?: string;
  /** Position within a sender group controlling spacing, tail and joined corners. */
  position?: J3MessagePosition;
  /** Optional channel or group label prefixed before the time. */
  group?: string;
  /** Quoted text shorthand (string); quote object takes precedence when both are set. */
  reply?: string;
  /** Structured reply quote with sender, text and optional thumbnail image. */
  quote?: J3MessageQuote;
  /** Reaction chips displayed beneath the bubble. */
  reactions?: readonly J3MessageReaction[];
  /** Attached document file name. */
  file?: string;
  /** Human-readable size label beside the file attachment. */
  size?: string;
  /** Failure reason shown beside the Retry action when state is "failed". */
  error?: string;
  /** Link preview card object validated through safeUrl/linkAttrs. */
  link?: J3MessageLink;
  /** Shows the round forward button beside the bubble. */
  forward?: boolean;
  /** Renders a centred system notice pill instead of a message bubble. */
  system?: boolean;
  selectable?: J3Selectable;
}

export interface J3MessageBubbleSlots {
  default?(): unknown;
  actions?(): unknown;
  meta?(): unknown;
}

export interface J3MessageBubbleEvents {
  retry: [];
  zoom: [src: string];
  react: [reaction: J3MessageReaction];
  forward: [];
  quote: [quote: J3MessageQuote];
}

export const messageBubbleDefaults = {
  text: undefined,
  own: false,
  sender: undefined,
  senderNote: undefined,
  senderColor: undefined,
  time: undefined,
  state: undefined,
  image: undefined,
  images: undefined,
  media: undefined,
  alt: undefined,
  translation: undefined,
  lang: undefined,
  position: undefined,
  group: undefined,
  reply: undefined,
  quote: undefined,
  reactions: undefined,
  file: undefined,
  size: undefined,
  error: undefined,
  link: undefined,
  forward: false,
  system: false,
  selectable: undefined,
} as const satisfies Partial<J3MessageBubbleProps>;

/** Maps non-tick bubble states to J3Status state and label (v1.38 chat-i6.js:72). */
export const BUBBLE_STATUS_MAP: Readonly<Record<string, readonly [J3StatusState, string]>> = {
  held: ["waiting", "On hold"],
  failed: ["failed", "Failed"],
  unclear: ["unknown", "Unclear"],
  marked: ["ok", "Marked sent by you"],
  draft: ["queued", "Draft"],
  stopped: ["warning", "Stopped"],
};

export const messageBubbleMetadata = {
  props: {
    text: { required: false, type: "string" },
    own: { required: false, type: "boolean", default: false },
    sender: { required: false, type: "string" },
    senderNote: { required: false, type: "string" },
    senderColor: { required: false, type: "string" },
    time: { required: false, type: "string" },
    state: {
      required: false,
      type: '"sending" | "sent" | "delivered" | "read" | "edited" | "deleted" | "held" | "failed" | "unclear" | "marked" | "draft" | "stopped"',
    },
    image: { required: false, type: "string" },
    images: { required: false, type: "readonly string[]" },
    media: { required: false, type: "readonly string[]" },
    alt: { required: false, type: "string" },
    translation: { required: false, type: "string" },
    lang: { required: false, type: "string" },
    position: { required: false, type: '"single" | "first" | "middle" | "last"' },
    group: { required: false, type: "string" },
    reply: { required: false, type: "string" },
    quote: { required: false, type: "J3MessageQuote" },
    reactions: { required: false, type: "readonly J3MessageReaction[]" },
    file: { required: false, type: "string" },
    size: { required: false, type: "string" },
    error: { required: false, type: "string" },
    link: { required: false, type: "J3MessageLink" },
    forward: { required: false, type: "boolean", default: false },
    system: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    actions: { props: [] },
    meta: { props: [] },
  },
  events: {
    retry: { payload: [] },
    zoom: { payload: ["src: string"] },
    react: { payload: ["reaction: J3MessageReaction"] },
    forward: { payload: [] },
    quote: { payload: ["quote: J3MessageQuote"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3MessageBubbleProps, J3MessageBubbleSlots, J3MessageBubbleEvents>;

export interface J3MessageItem extends Omit<J3MessageBubbleProps, "position" | "selectable"> {
  /** Stable identifier used for keys, unread divider matching and multi-selection. */
  id?: J3MessageId;
  /** Day heading label; a sticky day pill renders whenever this changes. */
  day?: string;
}

export interface J3MessageListProps {
  /** Chronological conversation messages grouped by day and consecutive sender. Threads above 200 messages use measured variable-height windowing (above 200 messages, browser find-in-page searches only rendered rows). */
  messages?: readonly J3MessageItem[];
  /** Name of the participant currently typing; renders the three-dot typing indicator. */
  typing?: string;
  /** Message id where the unread divider is inserted. */
  unread?: J3MessageId;
  /** Number of unread messages shown in the unread divider and jump-to-latest badge. */
  unreadCount?: number;
  /** Shows a loading skeleton at the top of the thread. */
  loading?: boolean;
  /** Shows a "Load earlier" action at the top of the thread when not loading. */
  hasMore?: boolean;
  /** Maximum viewport height in pixels (default 360). */
  height?: number;
  /** Accessible name for the scroll region and conversation log. */
  label?: string;
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Compatible alias for `multiSelect` (default false). */
  selection?: boolean;
  /** Selected message ids when multiSelect or selection is enabled (v-model:selected). */
  selected?: readonly J3MessageId[];
  /** Unique scroll-memory key forwarded to J3ScrollArea. */
  scrollKey?: string;
  selectable?: J3Selectable;
}

export interface J3MessageListSlots {
  message?(scope: { message: J3MessageItem; position: J3MessagePosition }): unknown;
  empty?(): unknown;
  selectionActions?(scope: { selected: readonly J3MessageId[]; clear: () => void }): unknown;
}

export interface J3MessageListEvents {
  retry: [message: J3MessageItem];
  react: [message: J3MessageItem, reaction: J3MessageReaction];
  zoom: [message: J3MessageItem, src: string];
  older: [];
  "update:selected": [selected: J3MessageId[]];
  latest: [];
  forward: [message: J3MessageItem];
  quote: [message: J3MessageItem, quote: J3MessageQuote];
}

export const messageListDefaults = {
  messages: undefined,
  typing: undefined,
  unread: undefined,
  unreadCount: undefined,
  loading: false,
  hasMore: false,
  height: 360,
  label: undefined,
  multiSelect: false,
  selection: false,
  selected: undefined,
  scrollKey: undefined,
  selectable: undefined,
} as const satisfies Partial<J3MessageListProps>;

export const messageListMetadata = {
  props: {
    messages: { required: false, type: "readonly J3MessageItem[]" },
    typing: { required: false, type: "string" },
    unread: { required: false, type: "string | number" },
    unreadCount: { required: false, type: "number" },
    loading: { required: false, type: "boolean", default: false },
    hasMore: { required: false, type: "boolean", default: false },
    height: { required: false, type: "number", default: 360 },
    label: { required: false, type: "string" },
    multiSelect: { required: false, type: "boolean", default: false },
    selection: { required: false, type: "boolean", default: false },
    selected: { required: false, type: "readonly (string | number)[]" },
    scrollKey: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    message: { props: ["scope: { message: J3MessageItem; position: J3MessagePosition }"] },
    empty: { props: [] },
    selectionActions: { props: ["scope: { selected: readonly (string | number)[]; clear: () => void }"] },
  },
  events: {
    retry: { payload: ["message: J3MessageItem"] },
    react: { payload: ["message: J3MessageItem", "reaction: J3MessageReaction"] },
    zoom: { payload: ["message: J3MessageItem", "src: string"] },
    older: { payload: [] },
    "update:selected": { payload: ["selected: (string | number)[]"] },
    latest: { payload: [] },
    forward: { payload: ["message: J3MessageItem"] },
    quote: { payload: ["message: J3MessageItem", "quote: J3MessageQuote"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3MessageListProps, J3MessageListSlots, J3MessageListEvents>;
