import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3DialogEvents, J3DialogWidth } from "./dialog";

// J3ShortcutsDialog: a J3Dialog that lists keyboard shortcuts, one row each, from the frozen v1.38 kit (messages.js).

/** One shortcut: what it does and the keys to press. */
export interface J3Shortcut {
  /** What the shortcut does, at the start of the row. */
  label: string;
  /** The keys, one entry per physical key (["Ctrl", "K"]); each is drawn as its own J3Kbd. */
  keys: readonly string[];
}

export interface J3ShortcutsDialogProps {
  /** Controls dialog visibility (v-model:open). */
  open?: boolean;
  /** Heading text, which also names the dialog (defaults to "Keyboard shortcuts"). */
  title?: string;
  /** The shortcuts, one row each, in the order given. */
  items?: readonly J3Shortcut[];
  /** Dialog width preset: sm (400 px), md (560 px), or lg (720 px). */
  width?: J3DialogWidth;
  /** Prevents Escape and backdrop presses from closing the dialog; the Close button still works. */
  persistent?: boolean;
  selectable?: J3Selectable;
}

export type J3ShortcutsDialogEvents = J3DialogEvents;

export const shortcutsDialogDefaults = {
  open: false,
  title: undefined,
  items: undefined,
  width: "sm" as J3DialogWidth,
  persistent: false,
  selectable: undefined,
} as const satisfies Partial<J3ShortcutsDialogProps>;

export const shortcutsDialogMetadata = {
  props: {
    open: { required: false, type: "boolean", default: shortcutsDialogDefaults.open },
    title: { required: false, type: "string" },
    items: { required: false, type: "readonly J3Shortcut[]" },
    width: { required: false, type: '"sm" | "md" | "lg"', default: shortcutsDialogDefaults.width },
    persistent: { required: false, type: "boolean", default: shortcutsDialogDefaults.persistent },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: { "update:open": { payload: ["open: boolean"] } },
  methods: {},
} satisfies ComponentMetadata<J3ShortcutsDialogProps, Record<never, never>, J3ShortcutsDialogEvents>;
