import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3TreeItem } from "./tree";

export type J3FileBrowserPlace = string | {
  readonly id?: string | number;
  readonly label: string;
  readonly icon?: string;
};

export type J3FileBrowserTab = string | {
  readonly id?: string | number;
  readonly label: string;
  readonly icon?: string;
};

export type J3FileBrowserPathSegment = string | {
  readonly id?: string | number;
  readonly label: string;
};

export type J3FileBrowserRowKind = "file" | "folder" | "image" | "zip";
export type J3FileBrowserTimeUnit = "ms" | "s" | "mmdd";

export interface J3FileBrowserRow {
  readonly id?: string | number;
  readonly name: string;
  readonly date?: string;
  /** Numeric timestamp for date sorting: Unix milliseconds by default (or MMDD.HHMM shorthand in [101, 1231.2359] when timeUnit is omitted). Use timeUnit to disambiguate seconds ("s"), raw milliseconds ("ms"), or shorthand ("mmdd"). */
  readonly time?: number;
  /** Explicit unit for numeric time values: "ms" (Unix milliseconds), "s" (Unix seconds), or "mmdd" (compact MMDD.HHMM shorthand). */
  readonly timeUnit?: J3FileBrowserTimeUnit;
  readonly type?: string;
  readonly size?: string;
  readonly bytes?: number;
  readonly group?: string;
  readonly kind?: J3FileBrowserRowKind;
}

export interface J3FileBrowserProps {
  /** Tree entries displayed in the folder tree (classic mode and explorer navigation pane). */
  items?: readonly J3TreeItem[];
  /** Currently selected tree node identifier (supports v-model). */
  modelValue?: string | number;
  /** Expanded folder identifiers in the tree (supports v-model:expanded). */
  expanded?: readonly (string | number)[];
  /** Pinned locations shown above the folder tree in classic mode. */
  places?: readonly J3FileBrowserPlace[];
  /** Optional uppercase heading above the tree in classic mode. */
  treeLabel?: string;
  /** Optional status footer text in classic mode. */
  footer?: string;
  /** Switches to the Windows-style Explorer view with tabs, breadcrumbs, command bar, sortable grid and status bar. */
  explorer?: boolean;
  /** Open tabs rendered in explorer mode. */
  tabs?: readonly J3FileBrowserTab[];
  /** Breadcrumb path segments rendered in explorer mode. */
  path?: readonly J3FileBrowserPathSegment[];
  /** Details grid rows rendered in explorer mode. */
  rows?: readonly J3FileBrowserRow[];
  /** Currently selected row id in explorer mode (supports v-model:selected). */
  selected?: string | number;
  /** Enables standard multi-select on explorer rows with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Controlled selected row ids when multiSelect is enabled in explorer mode (`v-model:selectedIds`). */
  selectedIds?: readonly (string | number)[];
  /** Pinned folders shown in the explorer navigation pane. */
  pinned?: readonly J3FileBrowserPlace[];
  /** Optional total item count shown in the explorer status bar (defaults to rows.length). */
  total?: number;
  /** Enables the Paste command in explorer mode when true. */
  clipboard?: boolean;
  /** Enables the Back button in explorer mode (default true). */
  canBack?: boolean;
  /** Enables the Forward button in explorer mode (default false). */
  canForward?: boolean;
  /** Overrides Up and Backspace parent-navigation availability in explorer mode (defaults to path.length > 1). */
  canUp?: boolean;
  /** Active sidebar location label in explorer mode (matches built-in location name first, then pinned label, then pinned id fallback). */
  currentPlace?: string;
  /** Stacks the classic tree and detail panes vertically on narrow viewports (default true). */
  stack?: boolean;
  /** Collapses single-child folder chains (such as `a/b/c`) into one tree row (default false). */
  compactFolders?: boolean;
  /** Controls text selection (content defaults to on). */
  selectable?: J3Selectable;
}

export interface J3FileBrowserEvents {
  /** Emitted when the selected tree folder or file changes. */
  "update:modelValue": [value: string | number];
  /** Emitted when expanded tree branches change. */
  "update:expanded": [keys: Array<string | number>];
  /** Emitted when a tree node is activated or an explorer row is opened via Enter or double-click. */
  open: [item: J3TreeItem | J3FileBrowserRow];
  /** Emitted when a pinned place or explorer location is chosen. */
  place: [place: J3FileBrowserPlace];
  /** Emitted when the selected row changes in explorer mode. */
  "update:selected": [id: string | number];
  /** Emitted when the selected row ids change while multiSelect is enabled in explorer mode. */
  "update:selectedIds": [ids: Array<string | number>];
  /** Emitted with the action label when a command bar or tab command runs in explorer mode. */
  command: [name: string];
  /** Emitted with the target when Back/Forward/Up/Refresh, Backspace, or a breadcrumb is activated. */
  navigate: [target: J3FileBrowserPathSegment];
  /** Emitted when an explorer window tab is selected. */
  tab: [tab: J3FileBrowserTab];
  /** Emitted with the target tab when its Close button is activated in explorer mode. */
  "close-tab": [tab: J3FileBrowserTab];
}

export interface J3FileBrowserSlots {
  /** Detail pane rendered beside the tree in classic mode; falls back to J3EmptyState. */
  detail?(scope: { id: string | number | undefined }): unknown;
  /** Optional bar rendered above the splitter in classic mode. */
  bar?(): unknown;
  /** Optional bulk action controls rendered inside the multi-select bar in explorer mode. */
  selectionActions?(scope: { selected: readonly (string | number)[]; clear: () => void }): unknown;
}

export const fileBrowserDefaults = {
  items: undefined,
  modelValue: undefined,
  expanded: undefined,
  places: undefined,
  treeLabel: undefined,
  footer: undefined,
  explorer: false,
  tabs: undefined,
  path: undefined,
  rows: undefined,
  selected: undefined,
  multiSelect: false,
  selectedIds: undefined,
  pinned: undefined,
  total: undefined,
  clipboard: false,
  canBack: true,
  canForward: false,
  canUp: undefined,
  currentPlace: undefined,
  stack: true,
  compactFolders: false,
  selectable: undefined,
} as const satisfies Partial<J3FileBrowserProps>;

export const fileBrowserMetadata = {
  props: {
    items: { required: false, type: "readonly J3TreeItem[]" },
    modelValue: { required: false, type: "string | number" },
    expanded: { required: false, type: "readonly (string | number)[]" },
    places: { required: false, type: "readonly J3FileBrowserPlace[]" },
    treeLabel: { required: false, type: "string" },
    footer: { required: false, type: "string" },
    explorer: { required: false, type: "boolean", default: fileBrowserDefaults.explorer },
    tabs: { required: false, type: "readonly J3FileBrowserTab[]" },
    path: { required: false, type: "readonly J3FileBrowserPathSegment[]" },
    rows: { required: false, type: "readonly J3FileBrowserRow[]" },
    selected: { required: false, type: "string | number" },
    multiSelect: { required: false, type: "boolean", default: fileBrowserDefaults.multiSelect },
    selectedIds: { required: false, type: "readonly (string | number)[]" },
    pinned: { required: false, type: "readonly J3FileBrowserPlace[]" },
    total: { required: false, type: "number" },
    clipboard: { required: false, type: "boolean", default: fileBrowserDefaults.clipboard },
    canBack: { required: false, type: "boolean", default: fileBrowserDefaults.canBack },
    canForward: { required: false, type: "boolean", default: fileBrowserDefaults.canForward },
    canUp: { required: false, type: "boolean" },
    currentPlace: { required: false, type: "string" },
    stack: { required: false, type: "boolean", default: fileBrowserDefaults.stack },
    compactFolders: { required: false, type: "boolean", default: fileBrowserDefaults.compactFolders },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    detail: { props: ["scope: { id: string | number | undefined }"] },
    bar: { props: [] },
    selectionActions: { props: ["scope: { selected: readonly (string | number)[]; clear: () => void }"] },
  },
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    "update:expanded": { payload: ["keys: Array<string | number>"] },
    open: { payload: ["item: J3TreeItem | J3FileBrowserRow"] },
    place: { payload: ["place: J3FileBrowserPlace"] },
    "update:selected": { payload: ["id: string | number"] },
    "update:selectedIds": { payload: ["ids: Array<string | number>"] },
    command: { payload: ["name: string"] },
    navigate: { payload: ["target: J3FileBrowserPathSegment"] },
    tab: { payload: ["tab: J3FileBrowserTab"] },
    "close-tab": { payload: ["tab: J3FileBrowserTab"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FileBrowserProps, J3FileBrowserSlots, J3FileBrowserEvents>;
