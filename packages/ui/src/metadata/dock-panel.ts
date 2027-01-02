import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

/** Edge where the docked side panel sits ("right" default, or "left"). */
export type J3DockPanelSide = "right" | "left";

/** Layout mode: auto switches docked (>= 1024 px), content-fill (600-1023 px right), and fullscreen (< 600 px). */
export type J3DockPanelMode = "auto" | "docked" | "content-fill" | "fullscreen";

/** Resolved layout mode after evaluating viewport width. */
export type J3DockPanelResolvedMode = Exclude<J3DockPanelMode, "auto">;

export interface J3DockPanelProps {
  /** Controls panel visibility (v-model:open). */
  open?: boolean;
  /** Heading text shown in the panel header and used as its accessible name. */
  title?: string;
  /** Edge the panel docks to: right (default) or left. */
  side?: J3DockPanelSide;
  /** Preferred docked width in pixels (number) or CSS length. Clamped to 540 px on right and 320 px on left. */
  width?: number | string;
  /** Layout mode: auto selects docked, content-fill or fullscreen by viewport width. */
  mode?: J3DockPanelMode;
  /** Inline-start offset in pixels reserved for a navigation rail when in content-fill mode. */
  railOffset?: number;
  /** Prevents Escape from closing the panel; the Close / Back button still works. */
  persistent?: boolean;
  /** Label shown on the Back button in content-fill and fullscreen modes. */
  backLabel?: string;
  /** Accessible label for the Close icon button in docked mode. */
  closeLabel?: string;
  /** Optional scroll key passed to the body J3ScrollArea. */
  scrollKey?: string;
  selectable?: J3Selectable;
}

export interface J3DockPanelSlots {
  default?(): unknown;
  "title-extra"?(): unknown;
  "header-actions"?(scope: { close: () => void }): unknown;
  footer?(scope: { close: () => void }): unknown;
}

export interface J3DockPanelEvents {
  "update:open": [open: boolean];
}

export interface J3DockPanelMethods {
  open(): void;
  close(): void;
}

export const dockPanelDefaults = {
  open: false,
  title: "Details",
  side: "right" as J3DockPanelSide,
  width: 400 as number | string,
  mode: "auto" as J3DockPanelMode,
  railOffset: 0,
  persistent: false,
  backLabel: "Back",
  closeLabel: "Close panel",
  scrollKey: undefined,
  selectable: undefined,
} as const satisfies Partial<J3DockPanelProps>;

export const dockPanelMetadata = {
  props: {
    open: { required: false, type: "boolean", default: dockPanelDefaults.open },
    title: { required: false, type: "string", default: dockPanelDefaults.title },
    side: { required: false, type: '"right" | "left"', default: dockPanelDefaults.side },
    width: { required: false, type: "number | string", default: dockPanelDefaults.width },
    mode: { required: false, type: '"auto" | "docked" | "content-fill" | "fullscreen"', default: dockPanelDefaults.mode },
    railOffset: { required: false, type: "number", default: dockPanelDefaults.railOffset },
    persistent: { required: false, type: "boolean", default: dockPanelDefaults.persistent },
    backLabel: { required: false, type: "string", default: dockPanelDefaults.backLabel },
    closeLabel: { required: false, type: "string", default: dockPanelDefaults.closeLabel },
    scrollKey: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    "title-extra": { props: [] },
    "header-actions": { props: ["scope: { close: () => void }"] },
    footer: { props: ["scope: { close: () => void }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {
    open: { parameters: [], returns: "void" },
    close: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3DockPanelProps, J3DockPanelSlots, J3DockPanelEvents, J3DockPanelMethods>;
