import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3TextModelModifiers } from "./text-field";

// J3Composer metadata and TypeScript contracts from v1.38 chat-i6.js.
// Spec rule msg.composer grow cap: 170 px (calc(9 * 18px + 8px)) inside J3ScrollArea.

export type J3ComposerState = "draft" | "proposed" | "approved" | "held" | (string & {});

/** Maximum auto-grow viewport height in pixels before J3ScrollArea scrolls (v1.38 html:1372). */
export const COMPOSER_MAX_HEIGHT_PX = 170;

export interface J3ComposerProps {
  /** Current message draft (v-model). The caller clears it only after accepting the send event. */
  modelValue?: string;
  /** Vue v-model modifiers (trim, lazy) shared with J3Textarea. With lazy, give each conversation its own `:key`, so a draft never moves to another chat. */
  modelModifiers?: J3TextModelModifiers;
  /** Accessible name for the scroll region and message textarea (default "Message"). */
  label?: string;
  /** Optional draft/review status line rendered above the composer row. */
  state?: J3ComposerState;
  /** Placeholder text shown when the draft is empty (default "Message"). */
  placeholder?: string;
  /** Disables the textarea and all toolbar and send/record controls. */
  disabled?: boolean;
  /** Shows the busy spinner on the send action and makes the textarea read-only while sending. */
  loading?: boolean;
  /** Shows the file attachment button inside the pill (default true). */
  attach?: boolean;
  /** Shows the camera button inside the pill while the draft is empty (default true). */
  camera?: boolean;
  /** Shows the emoji picker button inside the pill (default true). */
  emoji?: boolean;
  /** Shows the voice record action on the primary button while the draft is empty (default true). */
  voice?: boolean;
  /** Makes the textarea read-only and disables all toolbar and send/record actions. */
  readonly?: boolean;
  /** BCP 47 language tag applied to the textarea. */
  lang?: string;
  selectable?: J3Selectable;
}

export interface J3ComposerSlots {
  actions?(): unknown;
}

export interface J3ComposerEvents {
  "update:modelValue": [value: string];
  send: [value: string];
  attach: [];
  camera: [];
  emoji: [];
  record: [];
}

export interface J3ComposerMethods {
  focus(): void;
}

export const composerDefaults = {
  modelValue: undefined,
  modelModifiers: undefined,
  label: undefined,
  state: undefined,
  placeholder: undefined,
  disabled: false,
  loading: false,
  attach: true,
  camera: true,
  emoji: true,
  voice: true,
  readonly: false,
  lang: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ComposerProps>;

/** Built-in status labels for J3Composer state prop (v1.38 chat-i6.js:175). */
export const COMPOSER_STATE_LABELS: Readonly<Record<string, string>> = {
  draft: "Draft",
  proposed: "Agent-proposed draft",
  approved: "Approved",
  held: "On hold",
};

export const composerMetadata = {
  props: {
    modelValue: { required: false, type: "string" },
    modelModifiers: { required: false, type: "{ trim?: boolean; lazy?: boolean }" },
    label: { required: false, type: "string" },
    state: { required: false, type: '"draft" | "proposed" | "approved" | "held" | (string & {})' },
    placeholder: { required: false, type: "string" },
    disabled: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    attach: { required: false, type: "boolean", default: true },
    camera: { required: false, type: "boolean", default: true },
    emoji: { required: false, type: "boolean", default: true },
    voice: { required: false, type: "boolean", default: true },
    readonly: { required: false, type: "boolean", default: false },
    lang: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    actions: { props: [] },
  },
  events: {
    "update:modelValue": { payload: ["value: string"] },
    send: { payload: ["value: string"] },
    attach: { payload: [] },
    camera: { payload: [] },
    emoji: { payload: [] },
    record: { payload: [] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3ComposerProps, J3ComposerSlots, J3ComposerEvents, J3ComposerMethods>;
