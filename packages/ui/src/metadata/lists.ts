import type { J3Selectable } from "../config";
import type { J3MultiSelectKey } from "../primitives/multi-select";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display.ts";

// J3ListRow and J3ActivityRow: compact shared record/activity rows
// from the frozen v1.38 kit (layout.js row / J3ListRow / J3ActivityRow).

const STATUS_STATE_TYPE =
  '"online" | "away" | "busy" | "offline" | "working" | "review" | "ok" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "warn" | "fail" | "down" | "info"';

export interface J3RowProps {
  /** Primary record or activity title. Replaced by the default slot when provided. */
  title?: string;
  /** Secondary metadata line below the title. Replaced by the meta slot when provided. */
  meta?: string;
  /** Trailing scalar value shown in the end column. */
  value?: string | number;
  /** Optional J3Status state rendered in the leading position when the leading slot is absent. */
  state?: J3StatusState;
  /** Optional detail text line rendered below meta. */
  detail?: string;
  /** Short time string shown in the trailing end column. */
  time?: string;
  /** Optional numeric count rendered as a J3Badge in the trailing end column. */
  count?: number;
  /** Marks the row as unread with a leading unread dot and brighter bold title. */
  unread?: boolean;
  /** Marks the row as current or selected. */
  active?: boolean;
  /** Disables interaction (38% opacity, disabled border, not-allowed cursor, never lifts on hover per A31). */
  disabled?: boolean;
  /** Makes the whole row a single keyboard/pointer action via .j3-row-action. */
  interactive?: boolean;
  /** Safe destination URL (http/https, mailto, anchor, query, or relative path). Unsafe schemes are refused. */
  href?: string;
  selectable?: J3Selectable;
}

export type J3ListRowProps = J3RowProps;
export type J3ActivityRowProps = J3RowProps;

export interface J3RowSlots {
  leading?(): unknown;
  default?(): unknown;
  meta?(): unknown;
  trailing?(): unknown;
  actions?(): unknown;
}

export type J3ListRowSlots = J3RowSlots;
export type J3ActivityRowSlots = J3RowSlots;

export interface J3RowEvents {
  select: [];
  activate: [event: MouseEvent];
}

export type J3ListRowEvents = J3RowEvents;
export type J3ActivityRowEvents = J3RowEvents;

export const rowDefaults = {
  title: undefined,
  meta: undefined,
  value: undefined,
  state: undefined,
  detail: undefined,
  time: undefined,
  count: undefined,
  unread: false,
  active: false,
  disabled: false,
  interactive: false,
  href: undefined,
  selectable: undefined,
} as const satisfies Partial<J3RowProps>;

const rowMetadata = {
  props: {
    title: { required: false, type: "string" },
    meta: { required: false, type: "string" },
    value: { required: false, type: "string | number" },
    state: { required: false, type: STATUS_STATE_TYPE },
    detail: { required: false, type: "string" },
    time: { required: false, type: "string" },
    count: { required: false, type: "number" },
    unread: { required: false, type: "boolean", default: false },
    active: { required: false, type: "boolean", default: false },
    disabled: { required: false, type: "boolean", default: false },
    interactive: { required: false, type: "boolean", default: false },
    href: { required: false, type: "string" },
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
    activate: { payload: ["event: MouseEvent"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3RowProps, J3RowSlots, J3RowEvents>;

export const listRowMetadata = rowMetadata;
export const activityRowMetadata = rowMetadata;

export interface J3ListReorderPayload {
  from: number;
  to: number;
  items: unknown[];
}

export interface J3ListProps {
  /** Collection items rendered via the item slot or default J3ListRow. */
  items?: readonly unknown[];
  /** Message shown when items is empty and no empty slot is provided. */
  empty?: string;
  /** Enables pointer drag and keyboard reordering via a leading grip handle. */
  sortable?: boolean;
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Controlled selected item keys when multiSelect is enabled (`v-model:selected`). */
  selected?: readonly J3MultiSelectKey[];
  /** Optional stable key resolver for items when multiSelect is enabled (defaults to item.id, item.key, or index). */
  itemKey?: (item: unknown, index: number) => J3MultiSelectKey;
  /** Freezes row order while scrolling, dragging, or pressing a row, refreshing content in place until idle (`shell.order-hold`, default false). */
  holdOrder?: boolean;
  /** Caps initially rendered rows and shows a "Show N more" button when more items exist (omit to show all). */
  initialLimit?: number;
  /** Optional number of extra rows revealed per "Show N more" press; omit to reveal all remaining rows at once. */
  limitStep?: number;
  selectable?: J3Selectable;
}

export interface J3ListSlots {
  default?(): unknown;
  item?(scope: { item: unknown; index: number }): unknown;
  empty?(): unknown;
  selectionActions?(scope: { selected: readonly J3MultiSelectKey[]; clear: () => void }): unknown;
}

export interface J3ListEvents {
  select: [item: unknown];
  "update:items": [items: unknown[]];
  "update:selected": [selected: J3MultiSelectKey[]];
  reorder: [payload: J3ListReorderPayload];
}

export const listDefaults = {
  items: undefined,
  empty: undefined,
  sortable: false,
  multiSelect: false,
  selected: undefined,
  itemKey: undefined,
  holdOrder: false,
  initialLimit: undefined,
  limitStep: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ListProps>;

export const listMetadata = {
  props: {
    items: { required: false, type: "readonly unknown[]" },
    empty: { required: false, type: "string" },
    sortable: { required: false, type: "boolean", default: false },
    multiSelect: { required: false, type: "boolean", default: false },
    selected: { required: false, type: "readonly (string | number)[]" },
    itemKey: { required: false, type: "(item: unknown, index: number) => string | number" },
    holdOrder: { required: false, type: "boolean", default: false },
    initialLimit: { required: false, type: "number" },
    limitStep: { required: false, type: "number" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    item: { props: ["scope: { item: unknown; index: number }"] },
    empty: { props: [] },
    selectionActions: { props: ["scope: { selected: readonly (string | number)[]; clear: () => void }"] },
  },
  events: {
    select: { payload: ["item: unknown"] },
    "update:items": { payload: ["items: unknown[]"] },
    "update:selected": { payload: ["selected: (string | number)[]"] },
    reorder: { payload: ["payload: { from: number; to: number; items: unknown[] }"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ListProps, J3ListSlots, J3ListEvents>;
