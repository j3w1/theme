import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export type J3VirtualListAlign = "start" | "center" | "end" | "nearest";
export type J3VirtualListKey = string | number;

export interface J3VirtualListRange {
  start: number;
  end: number;
}

export interface J3VirtualListProps {
  items: readonly unknown[];
  itemHeight?: number;
  overscan?: number;
  height?: number;
  label?: string;
  itemKey?: (item: unknown, index: number) => J3VirtualListKey;
  /** Enables standard multi-select with hidden-until-hover checkboxes, selection mode, Shift ranges across off-DOM rows, touch long-press and Escape/Done (default false). */
  multiSelect?: boolean;
  /** Controlled selected item keys when multiSelect is enabled (`v-model:selected`). */
  selected?: readonly J3VirtualListKey[];
  selectable?: J3Selectable;
}

export interface J3VirtualListSlots {
  item?(scope: { item: unknown; index: number }): unknown;
  empty?(): unknown;
  selectionActions?(scope: { selected: readonly J3VirtualListKey[]; clear: () => void }): unknown;
}

export interface J3VirtualListEvents {
  range: [range: J3VirtualListRange];
  "update:selected": [selected: J3VirtualListKey[]];
}

export interface J3VirtualListMethods {
  measure(): void;
  scrollToIndex(index: number, align?: J3VirtualListAlign): void;
}

// Share literal defaults without leaving property reads on a frozen object in unrelated imports.
const itemHeight = 26;
const overscan = 4;
const label = "Rows";

/** Geometry from the frozen v1.38 J3VirtualList and its playground; none of these is a colour. */
export const VIRTUAL = /* @__PURE__ */ Object.freeze({
  /** Default row height, in pixels. */
  itemHeight,
  /** Rows drawn beyond each edge of the visible window. */
  overscan,
  /** Default height and the viewport the window assumes before it can measure (on the server); v1.38's default height. */
  viewport: 240,
  /** Default accessible name of the scroll region, as in v1.38. */
  label,
  /** Text shown in an empty list when the empty slot is not given. */
  empty: "No items",
});

export const virtualListDefaults = {
  itemHeight,
  overscan,
  height: undefined,
  label,
  itemKey: undefined,
  multiSelect: false,
  selected: undefined,
  selectable: undefined,
} as const satisfies Partial<J3VirtualListProps>;

export const virtualListMetadata = {
  props: {
    items: { required: true, type: "readonly unknown[]" },
    itemHeight: { required: false, type: "number", default: virtualListDefaults.itemHeight },
    overscan: { required: false, type: "number", default: virtualListDefaults.overscan },
    height: { required: false, type: "number" },
    label: { required: false, type: "string", default: virtualListDefaults.label },
    itemKey: { required: false, type: "(item: unknown, index: number) => string | number" },
    multiSelect: { required: false, type: "boolean", default: false },
    selected: { required: false, type: "readonly (string | number)[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    item: { props: ["scope: { item: unknown; index: number }"] },
    empty: { props: [] },
    selectionActions: { props: ["scope: { selected: readonly (string | number)[]; clear: () => void }"] },
  },
  events: {
    range: { payload: ["range: { start: number; end: number }"] },
    "update:selected": { payload: ["selected: (string | number)[]"] },
  },
  methods: {
    measure: { parameters: [], returns: "void" },
    scrollToIndex: { parameters: ["index: number", 'align?: "start" | "center" | "end" | "nearest"'], returns: "void" },
  },
} satisfies ComponentMetadata<J3VirtualListProps, J3VirtualListSlots, J3VirtualListEvents, J3VirtualListMethods>;

/** A positive pixel row height; anything else keeps the default. */
export const rowHeight = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : VIRTUAL.itemHeight;

/** A whole, non-negative overscan; anything else keeps the default. */
export const overscanRows = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? Math.floor(value) : VIRTUAL.overscan;

export interface VirtualWindowInput {
  count: number;
  itemHeight: number;
  overscan: number;
  offset: number;
  viewport: number;
}

/** The rows to draw: the visible window plus the overscan on each side, clamped to the list. */
export function virtualWindow({ count, itemHeight, overscan, offset, viewport }: VirtualWindowInput): J3VirtualListRange {
  if (!(count > 0)) return { start: 0, end: 0 };
  // A list that just shrank can report a stale offset beyond its new end; clamp it.
  const top = Math.min(Math.max(0, offset), Math.max(0, count * itemHeight - Math.max(0, viewport)));
  const start = Math.min(count, Math.max(0, Math.floor(top / itemHeight) - overscan));
  const end = Math.min(count, Math.ceil((top + Math.max(0, viewport)) / itemHeight) + overscan);
  return { start, end: Math.max(start, end) };
}

/** The scroll offset that shows row `index` with the given alignment, clamped to the list. */
export function indexOffset(index: number, align: J3VirtualListAlign, input: Omit<VirtualWindowInput, "overscan">): number {
  const { count, itemHeight, offset, viewport } = input;
  if (!(count > 0)) return 0;
  const row = Math.min(count - 1, Math.max(0, Number.isFinite(index) ? Math.trunc(index) : 0));
  const max = Math.max(0, count * itemHeight - viewport);
  const top = row * itemHeight;
  const bottom = top + itemHeight - viewport;
  let to: number;
  if (align === "center") to = top - (viewport - itemHeight) / 2;
  else if (align === "end") to = bottom;
  else if (align === "nearest") to = top < offset ? top : bottom > offset ? bottom : offset;
  else to = top;
  return Math.min(max, Math.max(0, to));
}

/** The default row text: a string or number as it is, else an object's label, else its string form. */
export function itemText(item: unknown): string {
  if (item !== null && typeof item === "object" && "label" in item) return String((item as { label: unknown }).label);
  return String(item);
}

/** The row key: the itemKey function, else the item's id, else its index. */
export function itemKeyOf<T>(item: T, index: number, key?: (item: T, index: number) => J3VirtualListKey): J3VirtualListKey {
  if (key) return key(item, index);
  if (item !== null && typeof item === "object" && "id" in item) {
    const id = (item as { id: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return id;
  }
  return index;
}
