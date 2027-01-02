import type { J3Selectable } from "../config";
import type { J3StorageInput, J3StorageLike } from "../primitives/storage";
import type { ComponentMetadata } from "./component";
import type { J3TabsItem } from "./tabs";

export type { J3StorageInput, J3StorageLike, J3TabsItem };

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
  /** Preferred docked width in pixels (number) or CSS length. Clamped to maxWidth (540 px right, 320 px left by default). */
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
  /** Optional section tabs rendered below the panel header via J3Tabs. */
  tabs?: readonly J3TabsItem[];
  /** Current active tab value (v-model:activeTab). */
  activeTab?: string | number;
  /** Accessible name for the panel tabs bar. */
  tabsLabel?: string;
  /** Enables the Previous item button in the header pager. */
  canPrev?: boolean;
  /** Enables the Next item button in the header pager. */
  canNext?: boolean;
  /** Zero-based index of the current item shown alongside itemTotal. */
  itemIndex?: number;
  /** Total number of items in the current pager sequence. */
  itemTotal?: number;
  /** Accessible label for the Previous pager button. */
  prevLabel?: string;
  /** Accessible label for the Next pager button. */
  nextLabel?: string;
  /** Enables pointer and keyboard drag-to-resize on the inner edge in docked mode. */
  resizable?: boolean;
  /** Minimum docked width in pixels when resizing. */
  minWidth?: number;
  /** Maximum docked width in pixels (defaults to 540 on right and 320 on left). */
  maxWidth?: number;
  /** Accessible label for the resize separator handle. */
  resizeLabel?: string;
  /** Optional app-supplied storage (or lazy getter) to remember resized docked width per device. */
  storage?: J3StorageInput;
  /** Key used when saving docked width to app-supplied storage. */
  storageKey?: string;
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
  "update:activeTab": [value: string | number];
  "update:width": [width: number];
  prev: [];
  next: [];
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
  tabs: undefined,
  activeTab: undefined,
  tabsLabel: "Panel sections",
  canPrev: false,
  canNext: false,
  itemIndex: undefined,
  itemTotal: undefined,
  prevLabel: "Previous item",
  nextLabel: "Next item",
  resizable: true,
  minWidth: 260,
  maxWidth: undefined,
  resizeLabel: "Resize side panel",
  storage: undefined,
  storageKey: "j3-dock-panel-width",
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
    tabs: { required: false, type: "readonly J3TabsItem[]" },
    activeTab: { required: false, type: "string | number" },
    tabsLabel: { required: false, type: "string", default: dockPanelDefaults.tabsLabel },
    canPrev: { required: false, type: "boolean", default: dockPanelDefaults.canPrev },
    canNext: { required: false, type: "boolean", default: dockPanelDefaults.canNext },
    itemIndex: { required: false, type: "number" },
    itemTotal: { required: false, type: "number" },
    prevLabel: { required: false, type: "string", default: dockPanelDefaults.prevLabel },
    nextLabel: { required: false, type: "string", default: dockPanelDefaults.nextLabel },
    resizable: { required: false, type: "boolean", default: dockPanelDefaults.resizable },
    minWidth: { required: false, type: "number", default: dockPanelDefaults.minWidth },
    maxWidth: { required: false, type: "number" },
    resizeLabel: { required: false, type: "string", default: dockPanelDefaults.resizeLabel },
    storage: { required: false, type: "J3StorageInput" },
    storageKey: { required: false, type: "string", default: dockPanelDefaults.storageKey },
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
    "update:activeTab": { payload: ["value: string | number"] },
    "update:width": { payload: ["width: number"] },
    prev: { payload: [] },
    next: { payload: [] },
  },
  methods: {
    open: { parameters: [], returns: "void" },
    close: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3DockPanelProps, J3DockPanelSlots, J3DockPanelEvents, J3DockPanelMethods>;
