<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useSelectable } from "../config";
import {
  fileBrowserDefaults,
  type J3FileBrowserEvents,
  type J3FileBrowserPathSegment,
  type J3FileBrowserPlace,
  type J3FileBrowserProps,
  type J3FileBrowserRow,
  type J3FileBrowserSlots,
  type J3FileBrowserTab,
  type J3FileBrowserTimeUnit,
} from "../metadata/file-browser";
import type { J3TreeItem } from "../metadata/tree";
import { J3Menu, toExplorerMenuItems, type J3MenuItem } from "../primitives/file-browser-menu";
import { useMultiSelect } from "../primitives/multi-select";
import J3SelectionBar from "../primitives/J3SelectionBar.vue";
import { numberText } from "../primitives/number";
import J3Checkbox from "./J3Checkbox.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Splitter from "./J3Splitter.vue";
import J3Tooltip from "./J3Tooltip.vue";
import J3Tree from "./J3Tree.vue";

defineOptions({ name: "J3FileBrowser" });

export type {
  J3FileBrowserEvents,
  J3FileBrowserPathSegment,
  J3FileBrowserPlace,
  J3FileBrowserProps,
  J3FileBrowserRow,
  J3FileBrowserRowKind,
  J3FileBrowserSlots,
  J3FileBrowserTab,
  J3FileBrowserTimeUnit,
} from "../metadata/file-browser";

const props = withDefaults(defineProps<J3FileBrowserProps>(), fileBrowserDefaults);
const emit = defineEmits<J3FileBrowserEvents>();
defineSlots<J3FileBrowserSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const ratio = ref(30);
const uid = useId();
const panelId = `${uid}-panel`;

type SortKey = "name" | "date" | "type" | "bytes";
const COLS: readonly (readonly [SortKey, string])[] = [
  ["name", "Name"],
  ["date", "Date modified"],
  ["type", "Type"],
  ["bytes", "Size"],
];

const DEFAULT_COL_WIDTHS = [0, 140, 132, 76] as const;
const MIN_COL_WIDTH = 64;
const MIN_NAME_WIDTH = 96;

const EX_GLYPHS: Record<string, string> = {
  back: "M13 8H3m4-4L3 8l4 4",
  forward: "M3 8h10m-4-4 4 4-4 4",
  up: "M8 13V3M4 7l4-4 4 4",
  refresh: "M13 8a5 5 0 1 1-1.5-3.5M13 2v3h-3",
  new: "M8 3v10M3 8h10",
  cut: "M5 11a2 2 0 1 0 0 .1M11 11a2 2 0 1 0 0 .1M6.3 9.6 12 2M9.7 9.6 4 2",
  copy: "M5 5h8v8H5zM3 11V3h8",
  paste: "M5 3H3v11h10V3h-2M6 2h4v3H6z",
  rename: "M2 5h9v6H2M13 3v10M12 3h2M12 13h2",
  share: "M9 3l5 4-5 4V9c-3 0-5 1-7 4 1-4 3-7 7-7z",
  trash: "M3 4h10M6 4V2h4v2M4 4l1 10h6l1-10",
  sort: "M5 3v10M2 10l3 3 3-3M11 13V3M8 6l3-3 3 3",
  view: "M2 4h12M2 8h12M2 12h12",
  more: "M3 8h.1M8 8h.1M13 8h.1",
  home: "M2 8 8 3l6 5M4 7v6h8V7",
  gallery: "M2 3h12v10H2zM2 11l4-4 3 3 2-2 3 3",
  pc: "M2 3h12v8H2zM6 14h4M8 11v3",
  chev: "M6 4l4 4-4 4",
  download: "M8 2v8M4.5 7 8 10.5 11.5 7M3 14h10",
  down: "M4 6l4 4 4-4",
  upSmall: "M4 10l4-4 4 4",
  pin: "M10 2l4 4-2 1-2 3 .5 2.5L4 6l2.5.5L9 4zM6 10l-4 4",
  file: "M4 2h5l3 3v9H4zM9 2v3h3",
  folder: "M2 4h4l1 1h7v8H2z",
  image: "M3 2h10v12H3zM3 11l3-3 3 3 2-2 2 2",
  close: "M4 4l8 8M12 4l-8 8",
};

const NEW_MENU_ITEMS = toExplorerMenuItems(["Folder", "Text document", "Markdown file"]);
const SORT_MENU_ITEMS = toExplorerMenuItems(COLS.map((c) => c[1]));
const VIEW_MENU_ITEMS = toExplorerMenuItems(["Details", "List", "Large icons"]);

const COLLATOR = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const SIZE_UNITS: Record<string, number> = {
  b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4,
};

const sortState = ref<{ key: SortKey; dir: 1 | -1 }>({ key: "date", dir: -1 });
const closedGroups = ref<Set<string>>(new Set());
const colWidths = ref<number[]>([...DEFAULT_COL_WIDTHS]);
const explorerEl = ref<HTMLElement | null>(null);
const tabsEl = ref<HTMLElement | null>(null);
const listEl = ref<HTMLElement | null>(null);
/** The box that scrolls the rows takes focus, and a grid may hold nothing focusable without a role: it is the row group. */
function nameRowgroup(area: unknown): void {
  const root = (area as { $el?: Element } | null)?.$el;
  root?.querySelector(".j3-scroll-area-viewport")?.setAttribute("role", "rowgroup");
}
const commandsEl = ref<HTMLElement | null>(null);
const listWidth = ref(640);
const explorerWidth = ref(800);
let activeToolbarEl: HTMLButtonElement | null = null;
let lastToolbarIndex = 0;
const activeRowKey = ref<string | null>(null);

function glyphPath(name: string | undefined): string {
  return EX_GLYPHS[name ?? "file"] ?? EX_GLYPHS.file;
}

function entryLabel(entry: J3FileBrowserPlace | J3FileBrowserTab | J3FileBrowserPathSegment): string {
  return typeof entry === "string" ? entry : entry.label;
}

function rowKey(row: J3FileBrowserRow): string | number {
  return row.id ?? row.name;
}

function typedKey(value: string | number): string {
  return typeof value === "number" ? `n:${value}` : `s:${value}`;
}

function tabBaseKey(tab: J3FileBrowserTab): string {
  if (typeof tab === "string") return `s:${tab}`;
  if (tab.id !== undefined) return `id:${typedKey(tab.id)}`;
  return `l:${JSON.stringify([tab.label, tab.icon ?? ""])}`;
}

function pinBaseKey(pin: J3FileBrowserPlace): string {
  if (typeof pin === "string") return `s:${pin}`;
  if (pin.id !== undefined) return `id:${typedKey(pin.id)}`;
  return `l:${pin.label}`;
}

function tabItemAttrs(id: string): Record<string, string> {
  return { "data-tab-id": id };
}

function rowKindGlyph(kind: J3FileBrowserRow["kind"]): string {
  if (kind === "folder") return "folder";
  if (kind === "image") return "image";
  return "file";
}

function countText(count: number, noun: string): string {
  return `${numberText(count)} ${count === 1 ? noun : `${noun}s`}`;
}

const rowsList = computed(() => props.rows ?? []);
const tabsList = computed(() => props.tabs ?? []);
const pathList = computed(() => props.path ?? []);
const pinnedList = computed(() => props.pinned ?? []);
const placesList = computed(() => props.places ?? []);

const tabEntries = computed(() => {
  const seen = new Map<string, number>();
  return tabsList.value.map((tab, index) => {
    const base = tabBaseKey(tab);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    // Occurrence-prefixed key is collision-free and independent of array index across unique-tab reorders.
    const id = `${count}:${base}`;
    return {
      tab,
      id,
      domId: `${uid}-tab-${index}`,
      label: entryLabel(tab),
      icon: typeof tab === "string" ? "folder" : (tab.icon || "folder"),
    };
  });
});

const activeTabId = ref<string>(tabEntries.value[0]?.id ?? "");
let activeTabRef: J3FileBrowserTab | undefined = tabEntries.value[0]?.tab;

watch(
  tabEntries,
  (nextEntries, prevEntries) => {
    const docActive = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const focusedItem = docActive && tabsEl.value?.contains(docActive)
      ? docActive.closest<HTMLElement>(".j3-ex-tab-item")
      : null;
    const focusedWasClose = Boolean(docActive?.classList.contains("j3-ex-close"));
    const focusedId = focusedItem?.dataset.tabId ?? null;
    const focusedPrevIdx = focusedId && prevEntries ? prevEntries.findIndex((entry) => entry.id === focusedId) : -1;
    const focusedPrevEntry = focusedPrevIdx >= 0 && prevEntries ? prevEntries[focusedPrevIdx] : null;
    let focusedWasRemoved = false;
    let focusedRelocatedId: string | null = null;
    if (focusedPrevEntry) {
      const refMatch = typeof focusedPrevEntry.tab === "object" && focusedPrevEntry.tab !== null
        ? (nextEntries.find((entry) => entry.id === focusedPrevEntry.id && entry.tab === focusedPrevEntry.tab) ??
            nextEntries.find((entry) => entry.tab === focusedPrevEntry.tab))
        : undefined;
      if (refMatch) {
        if (refMatch.id !== focusedPrevEntry.id) {
          focusedRelocatedId = refMatch.id;
        }
      } else {
        const idMatch = nextEntries.find((entry) => entry.id === focusedPrevEntry.id);
        const slidIn = Boolean(
          idMatch &&
            typeof focusedPrevEntry.tab === "object" &&
            focusedPrevEntry.tab !== null &&
            prevEntries?.some((p) => p.tab === idMatch.tab && p.tab !== focusedPrevEntry.tab),
        );
        focusedWasRemoved = !idMatch || slidIn;
      }
    }

    if (!nextEntries.length) {
      activeTabId.value = "";
      activeTabRef = undefined;
      if (focusedWasRemoved) {
        void nextTick(() => {
          tabsEl.value?.querySelector<HTMLElement>(".j3-ex-add")?.focus();
        });
      }
      return;
    }

    let activeRemoved = false;
    const byRef = typeof activeTabRef === "object" && activeTabRef !== null
      ? (nextEntries.find((entry) => entry.id === activeTabId.value && entry.tab === activeTabRef) ??
          nextEntries.find((entry) => entry.tab === activeTabRef))
      : undefined;
    if (byRef) {
      activeTabId.value = byRef.id;
    } else {
      const byId = nextEntries.find((entry) => entry.id === activeTabId.value);
      const slidIn = Boolean(
        byId &&
          typeof activeTabRef === "object" &&
          activeTabRef !== null &&
          prevEntries?.some((p) => p.tab === byId.tab && p.tab !== activeTabRef),
      );
      if (byId && !slidIn) {
        activeTabRef = byId.tab;
      } else {
        activeRemoved = true;
        const prevIdx = prevEntries?.findIndex((entry) => entry.id === activeTabId.value) ?? 0;
        const fallbackIdx = Math.max(0, Math.min(prevIdx < 0 ? 0 : prevIdx, nextEntries.length - 1));
        const fallback = nextEntries[fallbackIdx];
        activeTabId.value = fallback.id;
        activeTabRef = fallback.tab;
        if (prevEntries !== undefined) {
          emit("tab", fallback.tab);
        }
      }
    }

    if (focusedWasRemoved) {
      const targetIdx = activeRemoved
        ? nextEntries.findIndex((entry) => entry.id === activeTabId.value)
        : Math.max(0, Math.min(focusedPrevIdx < 0 ? 0 : focusedPrevIdx, nextEntries.length - 1));
      void nextTick(() => {
        const buttons = tabsEl.value?.querySelectorAll<HTMLElement>('[role="tab"]');
        buttons?.[Math.max(0, targetIdx)]?.focus();
      });
    } else if (focusedRelocatedId) {
      const targetIdx = nextEntries.findIndex((entry) => entry.id === focusedRelocatedId);
      if (targetIdx >= 0) {
        void nextTick(() => {
          const selector = focusedWasClose ? ".j3-ex-close" : '[role="tab"]';
          const buttons = tabsEl.value?.querySelectorAll<HTMLElement>(selector);
          buttons?.[targetIdx]?.focus();
        });
      }
    }
  },
  { immediate: true, flush: "pre" },
);

const activeTabEntry = computed(() =>
  tabEntries.value.find((entry) => entry.id === activeTabId.value) ?? tabEntries.value[0] ?? null,
);

const LOCATIONS = [
  ["Home", "home"],
  ["Gallery", "gallery"],
] as const;

const pinnedEntries = computed(() => {
  const seen = new Map<string, number>();
  return pinnedList.value.map((pin) => {
    const base = pinBaseKey(pin);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return {
      pin,
      navKey: `pin:${count}:${base}`,
      label: entryLabel(pin),
      id: typeof pin === "string" ? undefined : pin.id,
      icon: typeof pin === "string" ? "folder" : (pin.icon || "folder"),
    };
  });
});

function resolveNavKeyForPlace(place: string): string {
  if (!place) return "";
  if (LOCATIONS.some(([name]) => name === place)) return `loc:${place}`;
  const byLabel = pinnedEntries.value.find((entry) => entry.label === place);
  if (byLabel) return byLabel.navKey;
  const byId = pinnedEntries.value.find((entry) => entry.id !== undefined && String(entry.id) === place);
  if (byId) return byId.navKey;
  return "";
}

function resolveInitialNavKey(): string {
  if (props.currentPlace !== undefined) return resolveNavKeyForPlace(props.currentPlace);
  if (!pathList.value.length) return "loc:Home";
  const lastSeg = pathList.value[pathList.value.length - 1];
  if (typeof lastSeg !== "string" && lastSeg.id !== undefined) {
    const pinById = pinnedEntries.value.find(
      (entry) => entry.id !== undefined && typedKey(entry.id) === typedKey(lastSeg.id!),
    );
    if (pinById) return pinById.navKey;
  }
  const last = entryLabel(lastSeg);
  if (pathList.value.length === 1 && LOCATIONS.some(([name]) => name === last)) return `loc:${last}`;
  const pinMatch = pinnedEntries.value.find((entry) => entry.label === last);
  if (pinMatch) return pinMatch.navKey;
  return "";
}

const activeNavKey = ref<string>(resolveInitialNavKey());

watch(
  [() => props.currentPlace, () => props.path, () => props.pinned],
  () => {
    activeNavKey.value = props.currentPlace !== undefined ? resolveNavKeyForPlace(props.currentPlace) : resolveInitialNavKey();
  },
  { deep: true },
);

const canNavigateUp = computed(() => props.canUp ?? pathList.value.length > 1);

function navDisabled(navName: "Back" | "Forward" | "Up" | "Refresh"): boolean {
  if (navName === "Back") return !props.canBack;
  if (navName === "Forward") return !props.canForward;
  if (navName === "Up") return !canNavigateUp.value;
  return false;
}

const chosenRow = computed(() => {
  if (props.selected === undefined) return undefined;
  const target = typedKey(props.selected);
  return rowsList.value.find((r) => typedKey(rowKey(r)) === target);
});

const tabColumnsStyle = computed(() => ({
  "--_j3-ex-tab-columns": tabEntries.value.length
    ? `repeat(${tabEntries.value.length}, minmax(0, var(--_j3-ex-tab-track, 200px))) 24px`
    : "24px",
}));

const gridColsStyle = computed(() => ({
  "--_j3-ex-cols": `minmax(${MIN_NAME_WIDTH}px, 1fr) ${colWidths.value.slice(1).map((w) => `${w}px`).join(" ")}`,
}));

type SortDatum =
  | { readonly kind: "num"; readonly value: number }
  | { readonly kind: "text"; readonly value: string }
  | null;

function parseSizeBytes(raw: string | undefined): number | null {
  if (!raw) return null;
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|tb)$/i);
  if (!match) return null;
  const value = Number.parseFloat(match[1]);
  const unit = SIZE_UNITS[match[2].toLowerCase()];
  return Number.isFinite(value) && unit ? value * unit : null;
}

function parseMmddShorthand(val: number): number | null {
  if (val < 101 || val > 1231.2359) return null;
  const whole = Math.floor(val);
  const month = Math.floor(whole / 100);
  const day = whole % 100;
  const hhmm = Math.round((val - whole) * 10000);
  const hh = Math.floor(hhmm / 100);
  const mm = hhmm % 100;
  if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
    return Date.UTC(2000, month - 1, day, hh, mm);
  }
  return null;
}

function normalizeNumericTime(val: number, unit?: J3FileBrowserTimeUnit): number {
  // Explicit timeUnit disambiguates overlapping numeric encodings ("ms", "s", "mmdd").
  // When omitted, compact MMDD.HHMM shorthand in [101, 1231.2359] is supported and all other
  // finite numeric timestamps are preserved as Unix milliseconds.
  if (unit === "ms") return val;
  if (unit === "s") return val * 1000;
  if (unit === "mmdd") return parseMmddShorthand(val) ?? val;
  const shorthand = parseMmddShorthand(val);
  return shorthand !== null ? shorthand : val;
}

function parseDisplayDate(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const short = trimmed.match(/^([a-z]{3})\s+(\d{1,2})(?:,?\s+(\d{1,2}):(\d{2}))?$/i);
  if (short) {
    const m = MONTHS[short[1].toLowerCase()];
    if (!m) return null;
    const d = Number.parseInt(short[2], 10);
    const hh = short[3] ? Number.parseInt(short[3], 10) : 0;
    const mm = short[4] ? Number.parseInt(short[4], 10) : 0;
    return Date.UTC(2000, m - 1, d, hh, mm);
  }
  const isoLocal = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/);
  if (isoLocal) {
    const y = Number.parseInt(isoLocal[1], 10);
    const m = Number.parseInt(isoLocal[2], 10);
    const d = Number.parseInt(isoLocal[3], 10);
    const hh = isoLocal[4] ? Number.parseInt(isoLocal[4], 10) : 0;
    const mm = isoLocal[5] ? Number.parseInt(isoLocal[5], 10) : 0;
    const ss = isoLocal[6] ? Number.parseInt(isoLocal[6], 10) : 0;
    const ms = isoLocal[7] ? Number.parseInt(isoLocal[7].padEnd(3, "0"), 10) : 0;
    return Date.UTC(y, m - 1, d, hh, mm, ss, ms);
  }
  // Explicitly zoned ISO or RFC 2822 / HTTP dates (Z, GMT, UTC, or numeric ±HHMM / ±HH:MM offset).
  if (/(?:Z|\b(?:GMT|UTC)|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function rowSortValue(r: J3FileBrowserRow, key: SortKey): SortDatum {
  if (key === "name") return r.name ? { kind: "text", value: r.name } : null;
  if (key === "type") return r.type?.trim() ? { kind: "text", value: r.type } : null;
  if (key === "bytes") {
    if (typeof r.bytes === "number" && Number.isFinite(r.bytes)) return { kind: "num", value: r.bytes };
    const parsedSize = parseSizeBytes(r.size);
    return parsedSize !== null ? { kind: "num", value: parsedSize } : null;
  }
  if (typeof r.time === "number" && Number.isFinite(r.time)) {
    return { kind: "num", value: normalizeNumericTime(r.time, r.timeUnit) };
  }
  const parsedDate = parseDisplayDate(r.date);
  if (parsedDate !== null) return { kind: "num", value: parsedDate };
  return r.date?.trim() ? { kind: "text", value: r.date.trim() } : null;
}

function compareRows(a: J3FileBrowserRow, b: J3FileBrowserRow): number {
  const k = sortState.value.key;
  const x = rowSortValue(a, k);
  const y = rowSortValue(b, k);
  if (!x && !y) return COLLATOR.compare(a.name, b.name);
  if (!x) return 1;
  if (!y) return -1;
  if (x.kind !== y.kind) {
    // Parsed numeric timestamps always sort ahead of unparseable date text in either direction.
    return x.kind === "num" ? -1 : 1;
  }
  const base = x.kind === "num" && y.kind === "num"
    ? x.value - y.value
    : COLLATOR.compare(String(x.value), String(y.value));
  if (base === 0) return COLLATOR.compare(a.name, b.name);
  return base * sortState.value.dir;
}

interface RowGroup {
  readonly key: string;
  readonly name: string | null;
  readonly rows: readonly J3FileBrowserRow[];
}

const groupedRows = computed<readonly RowGroup[]>(() => {
  const out: Array<{ key: string; name: string | null; rows: J3FileBrowserRow[] }> = [];
  for (const r of rowsList.value) {
    const groupName = r.group && r.group.length > 0 ? r.group : null;
    const groupKey = groupName === null ? "ungrouped:" : `group:${groupName}`;
    let group = out.find((g) => g.key === groupKey);
    if (!group) {
      group = { key: groupKey, name: groupName, rows: [] };
      out.push(group);
    }
    group.rows.push(r);
  }
  for (const group of out) {
    group.rows = [...group.rows].sort((a, b) => {
      if ((a.kind === "folder") !== (b.kind === "folder") && sortState.value.key === "name") {
        return a.kind === "folder" ? -1 : 1;
      }
      return compareRows(a, b);
    });
  }
  return out;
});

type VisibleEntry =
  | { readonly kind: "group"; readonly key: string; readonly name: string; readonly rowIndex: number }
  | { readonly kind: "item"; readonly key: string; readonly row: J3FileBrowserRow; readonly rowIndex: number };

const visibleEntries = computed<readonly VisibleEntry[]>(() => {
  const out: VisibleEntry[] = [];
  let rowIndex = 2; // Row 1 is the column header row.
  for (const group of groupedRows.value) {
    if (group.name !== null) {
      out.push({ kind: "group", key: group.key, name: group.name, rowIndex: rowIndex++ });
    }
    if (group.name === null || !closedGroups.value.has(group.name)) {
      for (const row of group.rows) {
        out.push({ kind: "item", key: typedKey(rowKey(row)), row, rowIndex: rowIndex++ });
      }
    }
  }
  return out;
});

const visibleDataRows = computed(() =>
  visibleEntries.value.filter((entry): entry is Extract<VisibleEntry, { kind: "item" }> => entry.kind === "item"),
);

const totalAriaRowCount = computed(() => (!rowsList.value.length ? 2 : 1 + visibleEntries.value.length));
const isNarrowGrid = computed(() => explorerWidth.value <= 480);
const visibleColCount = computed(() => (isNarrowGrid.value ? 3 : 4));

function colAriaIndex(index: number): number | undefined {
  if (index === 0) return 1;
  if (index === 1) return 2;
  if (index === 2) return isNarrowGrid.value ? undefined : 3;
  return isNarrowGrid.value ? 3 : 4;
}

const visibleRowSelectionKeys = computed<Array<string | number>>(() =>
  visibleEntries.value.flatMap((entry) => (entry.kind === "item" ? [rowKey(entry.row)] : [])),
);

const ms = useMultiSelect<string | number>({
  enabled: () => Boolean(props.multiSelect),
  keys: () => visibleRowSelectionKeys.value,
  modelValue: () => props.selectedIds,
  onChange: (next) => emit("update:selectedIds", next),
});

function isRowSelected(entryKey: string, row: J3FileBrowserRow): boolean {
  if (props.multiSelect) return ms.isSelected(rowKey(row));
  return props.selected !== undefined && typedKey(props.selected) === entryKey;
}

watch(
  [visibleDataRows, () => props.selected],
  () => {
    const items = visibleDataRows.value;
    if (!items.length) {
      activeRowKey.value = null;
      return;
    }
    if (props.selected !== undefined) {
      const selKey = typedKey(props.selected);
      if (items.some((entry) => entry.key === selKey)) {
        activeRowKey.value = selKey;
        return;
      }
    }
    if (activeRowKey.value && items.some((entry) => entry.key === activeRowKey.value)) return;
    activeRowKey.value = items[0].key;
  },
  { immediate: true },
);

function sortBy(key: SortKey): void {
  if (sortState.value.key === key) {
    sortState.value = { key, dir: sortState.value.dir > 0 ? -1 : 1 };
  } else {
    sortState.value = { key, dir: key === "name" || key === "type" ? 1 : -1 };
  }
}

function toggleGroup(name: string): void {
  const next = new Set(closedGroups.value);
  if (next.has(name)) next.delete(name);
  else next.add(name);
  closedGroups.value = next;
}

function pickRow(row: J3FileBrowserRow, event?: MouseEvent): void {
  const key = rowKey(row);
  activeRowKey.value = typedKey(key);
  if (props.multiSelect) {
    if (event && ms.onRowClick(event, key)) return;
    if (event?.shiftKey) {
      ms.toggle(key, { shiftKey: true });
    }
    return;
  }
  emit("update:selected", key);
}

function onRowKeydown(event: KeyboardEvent, row: J3FileBrowserRow): void {
  if (props.multiSelect) {
    if (event.key === "Escape" && ms.selecting.value) {
      event.preventDefault();
      event.stopPropagation();
      ms.clear();
      return;
    }
    if (event.key === " " || event.code === "Space") {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) ms.toggle(rowKey(row), { shiftKey: event.shiftKey });
      return;
    }
  }
  if (event.key === " ") {
    event.preventDefault();
    pickRow(row);
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    pickRow(row);
    emit("open", row);
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
    const current = event.currentTarget as HTMLElement | null;
    const container = current?.closest(".j3-ex-list");
    if (!container || !current) return;
    const all = Array.from(container.querySelectorAll<HTMLElement>(".j3-ex-row"));
    const idx = all.indexOf(current);
    if (idx < 0) return;
    let nextIdx = idx;
    if (event.key === "ArrowDown") nextIdx = Math.min(all.length - 1, idx + 1);
    else if (event.key === "ArrowUp") nextIdx = Math.max(0, idx - 1);
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = all.length - 1;
    if (nextIdx !== idx) {
      event.preventDefault();
      const targetRow = visibleDataRows.value[nextIdx];
      if (targetRow) activeRowKey.value = targetRow.key;
      all[nextIdx].focus();
    }
  }
}

function onExplorerKeydown(event: KeyboardEvent): void {
  if (event.key !== "Backspace" || event.defaultPrevented) return;
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable)
  ) {
    return;
  }
  if (canNavigateUp.value) {
    event.preventDefault();
    if (props.currentPlace === undefined) activeNavKey.value = "";
    emit("navigate", "Up");
  }
}

function onNavButtonClick(navName: "Back" | "Forward" | "Up" | "Refresh"): void {
  if (navDisabled(navName)) return;
  if (props.currentPlace === undefined && navName !== "Refresh") activeNavKey.value = "";
  emit("navigate", navName);
}

function onBreadcrumbClick(seg: J3FileBrowserPathSegment): void {
  if (props.currentPlace === undefined) {
    if (typeof seg !== "string" && seg.id !== undefined) {
      const pinById = pinnedEntries.value.find(
        (entry) => entry.id !== undefined && typedKey(entry.id) === typedKey(seg.id!),
      );
      if (pinById) {
        activeNavKey.value = pinById.navKey;
        emit("navigate", seg);
        return;
      }
    }
    const lbl = entryLabel(seg);
    activeNavKey.value = LOCATIONS.some(([name]) => name === lbl) ? `loc:${lbl}` : "";
  }
  emit("navigate", seg);
}

function onLocationClick(locName: string): void {
  if (props.currentPlace === undefined) activeNavKey.value = `loc:${locName}`;
  emit("place", locName);
}

function onPinnedClick(pinEntry: (typeof pinnedEntries.value)[number]): void {
  if (props.currentPlace === undefined) activeNavKey.value = pinEntry.navKey;
  emit("place", pinEntry.pin);
}

function onTabSelect(entry: (typeof tabEntries.value)[number]): void {
  activeTabId.value = entry.id;
  activeTabRef = entry.tab;
  emit("tab", entry.tab);
}

function onTabClose(entry: (typeof tabEntries.value)[number]): void {
  emit("close-tab", entry.tab);
  emit("command", `Close tab: ${entry.label}`);
}

function onTabKeydown(event: KeyboardEvent, index: number): void {
  const entries = tabEntries.value;
  const count = entries.length;
  if (count <= 1) return;
  let next = -1;
  if (event.key === "ArrowRight") next = (index + 1) % count;
  else if (event.key === "ArrowLeft") next = (index - 1 + count) % count;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = count - 1;
  if (next < 0) return;
  event.preventDefault();
  const target = entries[next];
  activeTabId.value = target.id;
  activeTabRef = target.tab;
  emit("tab", target.tab);
  const tabs = tabsEl.value?.querySelectorAll<HTMLElement>('[role="tab"]');
  tabs?.[next]?.focus();
}

function toolbarButtons(): HTMLButtonElement[] {
  const root = commandsEl.value;
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")).filter(
    (btn) => !btn.closest(".j3-popover-panel"),
  );
}

function syncToolbarTabindex(): void {
  const buttons = toolbarButtons();
  if (!buttons.length) {
    activeToolbarEl = null;
    return;
  }
  const docActive = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
  const focusedBtn = docActive?.closest<HTMLButtonElement>("button") ?? null;
  const wasInToolbar = Boolean(
    commandsEl.value &&
      focusedBtn &&
      commandsEl.value.contains(focusedBtn) &&
      !focusedBtn.closest(".j3-popover-panel"),
  );

  let target: HTMLButtonElement;
  if (wasInToolbar && focusedBtn && buttons.includes(focusedBtn)) {
    target = focusedBtn;
  } else if (activeToolbarEl && buttons.includes(activeToolbarEl)) {
    target = activeToolbarEl;
  } else {
    target = buttons[Math.max(0, Math.min(lastToolbarIndex, buttons.length - 1))];
  }

  activeToolbarEl = target;
  lastToolbarIndex = buttons.indexOf(target);
  buttons.forEach((btn) => {
    btn.tabIndex = btn === target ? 0 : -1;
  });
  if (wasInToolbar && focusedBtn && !buttons.includes(focusedBtn)) {
    target.focus();
  }
}

function onToolbarFocusin(event: FocusEvent): void {
  const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("button");
  if (!target || target.closest(".j3-popover-panel")) return;
  const buttons = toolbarButtons();
  const idx = buttons.indexOf(target);
  if (idx >= 0) {
    activeToolbarEl = target;
    lastToolbarIndex = idx;
    buttons.forEach((btn, i) => {
      btn.tabIndex = i === idx ? 0 : -1;
    });
  }
}

function onToolbarKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target || target.closest(".j3-popover-panel")) return;
  if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
  const buttons = toolbarButtons();
  if (!buttons.length) return;
  const btn = target.closest<HTMLButtonElement>("button");
  const idx = btn ? buttons.indexOf(btn) : lastToolbarIndex;
  if (idx < 0) return;
  let next = idx;
  if (event.key === "ArrowRight") next = (idx + 1) % buttons.length;
  else if (event.key === "ArrowLeft") next = (idx - 1 + buttons.length) % buttons.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = buttons.length - 1;
  event.preventDefault();
  activeToolbarEl = buttons[next];
  lastToolbarIndex = next;
  buttons.forEach((el, i) => {
    el.tabIndex = i === next ? 0 : -1;
  });
  buttons[next].focus();
}

function reconcileColumnWidths(widths: readonly number[], containerWidth: number): number[] {
  const available = Math.max(MIN_COL_WIDTH * 3, Math.floor(containerWidth - MIN_NAME_WIDTH - 20));
  const w = [
    0,
    Math.max(MIN_COL_WIDTH, Math.round(widths[1])),
    Math.max(MIN_COL_WIDTH, Math.round(widths[2])),
    Math.max(MIN_COL_WIDTH, Math.round(widths[3])),
  ];
  let excess = w[1] + w[2] + w[3] - available;
  if (excess <= 0) return w;
  const reducible = [w[1] - MIN_COL_WIDTH, w[2] - MIN_COL_WIDTH, w[3] - MIN_COL_WIDTH];
  const totalReducible = reducible[0] + reducible[1] + reducible[2];
  if (totalReducible <= 0) return [0, MIN_COL_WIDTH, MIN_COL_WIDTH, MIN_COL_WIDTH];
  for (let idx = 0; idx < 3; idx++) {
    const cut = Math.min(reducible[idx], Math.floor((excess * reducible[idx]) / totalReducible));
    w[idx + 1] -= cut;
  }
  excess = w[1] + w[2] + w[3] - available;
  while (excess > 0) {
    let widest = -1;
    for (let c = 1; c <= 3; c++) {
      if (w[c] > MIN_COL_WIDTH && (widest < 0 || w[c] > w[widest])) widest = c;
    }
    if (widest < 0) break;
    w[widest] -= 1;
    excess -= 1;
  }
  return w;
}

function currentListWidth(): number {
  const measured = listEl.value?.clientWidth;
  return measured && measured > 0 ? measured : listWidth.value;
}

function isRtl(): boolean {
  return typeof window !== "undefined" && listEl.value
    ? window.getComputedStyle(listEl.value).direction === "rtl"
    : false;
}

let resizeObserver: ResizeObserver | null = null;

function bindObservers(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (!props.explorer) return;
  if (listEl.value?.clientWidth) {
    listWidth.value = listEl.value.clientWidth;
    colWidths.value = reconcileColumnWidths(colWidths.value, listWidth.value);
  }
  if (explorerEl.value?.clientWidth) {
    explorerWidth.value = explorerEl.value.clientWidth;
  }
  if (typeof ResizeObserver === "undefined") return;
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const nextW = entry.contentRect.width;
      if (nextW <= 0) continue;
      if (entry.target === listEl.value) {
        listWidth.value = nextW;
        const reconciled = reconcileColumnWidths(colWidths.value, nextW);
        colWidths.value = reconciled;
        if (activeDrag) {
          activeDrag.cancelSnapshot = reconcileColumnWidths(activeDrag.cancelSnapshot, nextW);
          activeDrag.before = reconciled.slice();
          activeDrag.startX = activeDrag.lastX;
        }
      } else if (entry.target === explorerEl.value) {
        explorerWidth.value = nextW;
      }
    }
  });
  if (listEl.value) resizeObserver.observe(listEl.value);
  if (explorerEl.value) resizeObserver.observe(explorerEl.value);
}

onMounted(() => {
  if (props.explorer) {
    syncToolbarTabindex();
    bindObservers();
  }
});

watch(
  [() => props.explorer, chosenRow, () => props.clipboard],
  () => {
    if (props.explorer) void nextTick(syncToolbarTabindex);
  },
);

watch(
  [() => props.explorer, listEl, explorerEl],
  () => {
    if (props.explorer) void nextTick(bindObservers);
    else {
      resizeObserver?.disconnect();
      resizeObserver = null;
    }
  },
);

function onSelectNew(item: J3MenuItem): void {
  emit("command", `New ${item.label}`);
}

function onSelectSort(item: J3MenuItem): void {
  const match = COLS.find(([, title]) => title === item.label);
  if (match) sortBy(match[0]);
}

function onSelectView(item: J3MenuItem): void {
  emit("command", `View ${item.label}`);
}

function colMaxWidth(boundaryIndex: number): number {
  const containerWidth = currentListWidth();
  const w = colWidths.value;
  if (boundaryIndex === 0) {
    return Math.max(MIN_COL_WIDTH, Math.floor(containerWidth - MIN_NAME_WIDTH - w[2] - w[3] - 20));
  }
  if (boundaryIndex === 1) {
    return Math.max(MIN_COL_WIDTH, w[1] + w[2] - MIN_COL_WIDTH);
  }
  return Math.max(MIN_COL_WIDTH, w[2] + w[3] - MIN_COL_WIDTH);
}

/**
 * Adjusts column widths so the visible boundary at the inline-end edge of column `boundaryIndex`
 * moves by `delta` pixels in inline direction (positive = inline-end), keeping trailing columns reachable.
 */
function adjustColumnBoundary(boundaryIndex: number, delta: number, baseWidths: readonly number[]): number[] {
  const containerWidth = currentListWidth();
  const reconciled = reconcileColumnWidths(baseWidths, containerWidth);
  const next = reconciled.slice();
  if (boundaryIndex === 0) {
    const maxW1 = Math.max(MIN_COL_WIDTH, Math.floor(containerWidth - MIN_NAME_WIDTH - reconciled[2] - reconciled[3] - 20));
    next[1] = Math.round(Math.min(maxW1, Math.max(MIN_COL_WIDTH, reconciled[1] - delta)));
  } else if (boundaryIndex === 1) {
    const clampedDelta = Math.max(MIN_COL_WIDTH - reconciled[1], Math.min(reconciled[2] - MIN_COL_WIDTH, delta));
    next[1] = Math.round(reconciled[1] + clampedDelta);
    next[2] = Math.round(reconciled[2] - clampedDelta);
  } else if (boundaryIndex === 2) {
    const clampedDelta = Math.max(MIN_COL_WIDTH - reconciled[2], Math.min(reconciled[3] - MIN_COL_WIDTH, delta));
    next[2] = Math.round(reconciled[2] + clampedDelta);
    next[3] = Math.round(reconciled[3] - clampedDelta);
  }
  return reconcileColumnWidths(next, containerWidth);
}

function onResizeKeydown(boundaryIndex: number, event: KeyboardEvent): void {
  const step = event.shiftKey ? 24 : 8;
  const dirSign = isRtl() ? -1 : 1;
  if (event.key === "ArrowRight") {
    event.preventDefault();
    colWidths.value = adjustColumnBoundary(boundaryIndex, step * dirSign, colWidths.value);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    colWidths.value = adjustColumnBoundary(boundaryIndex, -step * dirSign, colWidths.value);
  } else if (event.key === "Home") {
    event.preventDefault();
    colWidths.value = reconcileColumnWidths(DEFAULT_COL_WIDTHS, currentListWidth());
  }
}

interface ActiveColumnDrag {
  startX: number;
  lastX: number;
  before: number[];
  cancelSnapshot: number[];
}

let activeDrag: ActiveColumnDrag | null = null;
let activeDragCleanup: (() => void) | null = null;

function startColumnResize(boundaryIndex: number, event: PointerEvent): void {
  if (event.isPrimary === false || event.button !== 0) return;
  event.stopPropagation();
  activeDragCleanup?.();
  const handle = event.currentTarget as HTMLElement | null;
  const rtlSign = isRtl() ? -1 : 1;
  const initial = reconcileColumnWidths(colWidths.value, currentListWidth());
  colWidths.value = initial;
  const pointerId = event.pointerId;
  handle?.setPointerCapture?.(pointerId);

  const drag: ActiveColumnDrag = {
    startX: event.clientX,
    lastX: event.clientX,
    before: initial.slice(),
    cancelSnapshot: initial.slice(),
  };

  const onMove = (moveEvent: PointerEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    drag.lastX = moveEvent.clientX;
    colWidths.value = adjustColumnBoundary(boundaryIndex, (moveEvent.clientX - drag.startX) * rtlSign, drag.before);
  };
  const onUp = (upEvent: PointerEvent) => {
    if (upEvent.pointerId !== pointerId) return;
    cleanup();
  };
  const onCancel = (cancelEvent: PointerEvent) => {
    if (cancelEvent.pointerId !== pointerId) return;
    colWidths.value = reconcileColumnWidths(drag.cancelSnapshot, currentListWidth());
    cleanup();
  };
  const onLostCapture = (lostEvent: PointerEvent) => {
    if (lostEvent.pointerId !== pointerId) return;
    cleanup();
  };
  const onKey = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key === "Escape") {
      colWidths.value = reconcileColumnWidths(drag.cancelSnapshot, currentListWidth());
      cleanup();
    }
  };
  const cleanup = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    handle?.removeEventListener("lostpointercapture", onLostCapture);
    if (handle?.hasPointerCapture?.(pointerId)) {
      handle.releasePointerCapture(pointerId);
    }
    if (activeDrag === drag) activeDrag = null;
    activeDragCleanup = null;
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
  handle?.addEventListener("lostpointercapture", onLostCapture);
  activeDrag = drag;
  activeDragCleanup = cleanup;
}

watch(
  () => props.explorer,
  (isExplorer) => {
    if (!isExplorer) activeDragCleanup?.();
  },
);

onBeforeUnmount(() => {
  activeDragCleanup?.();
  resizeObserver?.disconnect();
  resizeObserver = null;
});

function onTreeModelUpdate(value: string | number): void {
  if (props.currentPlace === undefined) activeNavKey.value = "";
  emit("update:modelValue", value);
}

function onTreeSelect(item: J3TreeItem): void {
  emit("open", item);
}

const NAV_BUTTONS = [
  ["Back", "back"],
  ["Forward", "forward"],
  ["Up", "up"],
  ["Refresh", "refresh"],
] as const;
</script>

<template>
  <div
    v-if="explorer"
    ref="explorerEl"
    class="j3-explorer"
    data-j3-cmp="J3FileBrowser"
    :data-j3-selectable="String(resolvedSelectable)"
    @keydown="onExplorerKeydown"
  >
    <div
      ref="tabsEl"
      class="j3-ex-tabs"
      :style="tabColumnsStyle"
    >
      <!-- The Close and New tab buttons sit between the tabs, and a tablist may only own tabs. -->
      <span class="j3-ex-tablist" role="tablist" aria-label="Windows" :aria-owns="tabEntries.map((entry) => entry.domId).join(' ') || undefined" />
      <div
        v-for="(entry, i) in tabEntries"
        :key="entry.id"
        v-bind="tabItemAttrs(entry.id)"
        role="presentation"
        :class="['j3-ex-tab-item', { 'j3-ex-tab-item--active': activeTabEntry?.id === entry.id }]"
      >
        <button
          :id="entry.domId"
          type="button"
          class="j3-ex-tab"
          role="tab"
          :aria-selected="activeTabEntry?.id === entry.id ? 'true' : 'false'"
          :aria-controls="panelId"
          :tabindex="activeTabEntry?.id === entry.id ? 0 : -1"
          @click="onTabSelect(entry)"
          @keydown="onTabKeydown($event, i)"
        >
          <svg class="j3-ex-glyph j3-ex-tab-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path :d="glyphPath(entry.icon)" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="j3-ex-ellipsis">{{ entry.label }}</span>
        </button>
        <button
          type="button"
          class="j3-ex-close"
          :aria-label="`Close ${entry.label}`"
          @click="onTabClose(entry)"
        >
          <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path :d="glyphPath('close')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        class="j3-ex-add"
        aria-label="New tab"
        @click="emit('command', 'New tab')"
      >
        <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path :d="glyphPath('new')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>

    <div class="j3-ex-nav">
      <J3Tooltip
        v-for="[navName, navGlyph] in NAV_BUTTONS"
        :key="navName"
        :text="navName"
        :selectable="resolvedSelectable"
        class="j3-ex-tip"
      >
        <button
          type="button"
          class="j3-ex-cmd"
          :aria-label="navName"
          :disabled="navDisabled(navName)"
          @click="onNavButtonClick(navName)"
        >
          <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path :d="glyphPath(navGlyph)" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </J3Tooltip>
      <nav class="j3-ex-crumbs" aria-label="Address">
        <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path :d="glyphPath('pc')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <template v-for="(seg, i) in pathList" :key="`${i}:${entryLabel(seg)}`">
          <svg class="j3-ex-glyph j3-ex-crumb-sep" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path :d="glyphPath('chev')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <button
            type="button"
            class="j3-ex-crumb-btn"
            :aria-current="i === pathList.length - 1 ? 'location' : undefined"
            @click="onBreadcrumbClick(seg)"
          >{{ entryLabel(seg) }}</button>
        </template>
        <svg class="j3-ex-glyph j3-ex-crumb-sep" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path :d="glyphPath('chev')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </nav>
    </div>

    <div
      class="j3-ex-cmd-head j3-ms-head"
      @keydown="multiSelect ? ms.onContainerKeydown($event) : undefined"
    >
      <J3ScrollArea
        horizontal
        label="Commands"
        :class="['j3-ex-strip', { 'j3-ms-toolbar--hidden': multiSelect && ms.selecting.value }]"
        :inert="(multiSelect && ms.selecting.value) || undefined"
        :selectable="resolvedSelectable"
      >
      <div
        ref="commandsEl"
        class="j3-ex-commands"
        role="toolbar"
        aria-label="Commands"
        @focusin="onToolbarFocusin"
        @keydown="onToolbarKeydown"
      >
        <J3Menu class="j3-ex-menu" variant="tertiary" label="New" :items="NEW_MENU_ITEMS" :selectable="resolvedSelectable" @select="onSelectNew" />
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Tooltip text="Cut" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Cut" :disabled="!chosenRow" @click="emit('command', 'Cut')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('cut')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Copy" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Copy" :disabled="!chosenRow" @click="emit('command', 'Copy')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('copy')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Paste" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Paste" :disabled="!clipboard" @click="emit('command', 'Paste')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('paste')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Rename" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Rename" :disabled="!chosenRow" @click="emit('command', 'Rename')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('rename')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Share" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Share" :disabled="!chosenRow" @click="emit('command', 'Share')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('share')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Delete" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Delete" :disabled="!chosenRow" @click="emit('command', 'Delete')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('trash')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Menu class="j3-ex-menu" variant="tertiary" label="Sort" :items="SORT_MENU_ITEMS" :selectable="resolvedSelectable" @select="onSelectSort" />
        <J3Menu class="j3-ex-menu" variant="tertiary" label="View" :items="VIEW_MENU_ITEMS" :selectable="resolvedSelectable" @select="onSelectView" />
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Tooltip text="More" :selectable="resolvedSelectable" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="More" @click="emit('command', 'More')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('more')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
      </div>
      </J3ScrollArea>
      <J3SelectionBar
        v-if="multiSelect"
        :open="ms.selecting.value"
        :count-label="ms.countLabel.value"
        :announcement="ms.announcement.value"
        :all-selected="ms.allSelected.value"
        :some-selected="ms.someSelected.value"
        :empty="!ms.selectableKeys.value.length"
        :selectable="resolvedSelectable"
        @toggle-all="ms.toggleAll"
        @done="ms.clear"
      >
        <slot v-if="$slots.selectionActions" name="selectionActions" :selected="ms.selected.value" :clear="ms.clear" />
      </J3SelectionBar>
    </div>

    <div
      :id="panelId"
      class="j3-ex-body"
      :role="activeTabEntry ? 'tabpanel' : undefined"
      :aria-labelledby="activeTabEntry ? activeTabEntry.domId : undefined"
    >
      <nav class="j3-ex-pane" aria-label="Navigation">
        <J3ScrollArea label="Navigation pane" :selectable="resolvedSelectable">
          <strong class="j3-ex-tree-level">Locations</strong>
          <button
            v-for="[locName, locGlyph] in LOCATIONS"
            :key="locName"
            type="button"
            class="j3-ex-place"
            :aria-current="activeNavKey === `loc:${locName}` ? 'page' : undefined"
            @click="onLocationClick(locName)"
          >
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath(locGlyph)" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{{ locName }}</span>
          </button>
          <span class="j3-ex-caption">Folders</span>
          <J3Tree
            label="Folders"
            :items="items ?? []"
            :model-value="modelValue"
            :expanded="expanded"
            :selectable="resolvedSelectable"
            @update:model-value="onTreeModelUpdate"
            @update:expanded="emit('update:expanded', $event)"
            @select="onTreeSelect"
          />
          <template v-if="pinnedEntries.length">
            <span class="j3-ex-caption">Pinned</span>
            <button
              v-for="pinEntry in pinnedEntries"
              :key="pinEntry.navKey"
              type="button"
              class="j3-ex-place j3-ex-place--pinned"
              :aria-current="activeNavKey === pinEntry.navKey ? 'page' : undefined"
              @click="onPinnedClick(pinEntry)"
            >
              <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path :d="glyphPath(pinEntry.icon)" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span class="j3-ex-ellipsis">{{ pinEntry.label }}</span>
              <svg class="j3-ex-glyph j3-ex-pin" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path :d="glyphPath('pin')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </template>
        </J3ScrollArea>
      </nav>

      <div
        class="j3-ex-list-shell"
        @keydown="multiSelect ? ms.onContainerKeydown($event) : undefined"
      >
        <div
          ref="listEl"
          :class="['j3-ex-list', { 'j3-ex-list--multi-select': multiSelect, 'j3-ex-list--selecting': multiSelect && ms.selecting.value }]"
          role="grid"
          aria-label="Items"
          :aria-rowcount="totalAriaRowCount"
          :aria-colcount="visibleColCount"
          :aria-multiselectable="multiSelect ? 'true' : undefined"
          :style="gridColsStyle"
        >
          <div role="rowgroup">
          <div class="j3-ex-head" role="row" aria-rowindex="1">
            <div
              v-for="([colKey, colTitle], i) in COLS"
              :key="colKey"
              role="columnheader"
              :aria-colindex="colAriaIndex(i)"
              :aria-sort="sortState.key === colKey ? (sortState.dir > 0 ? 'ascending' : 'descending') : 'none'"
            >
              <button
                type="button"
                :class="['j3-ex-sort', { 'j3-ex-sort--num': colKey === 'bytes' }]"
                @click="sortBy(colKey)"
              >
                <span class="j3-ex-ellipsis">{{ colTitle }}</span>
                <svg
                  v-if="sortState.key === colKey"
                  class="j3-ex-glyph j3-ex-sort-mark"
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <path :d="glyphPath(sortState.dir > 0 ? 'upSmall' : 'down')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <span
                v-if="i < 3"
                class="j3-ex-resize"
                role="separator"
                tabindex="0"
                aria-orientation="vertical"
                :aria-valuemin="MIN_COL_WIDTH"
                :aria-valuemax="colMaxWidth(i)"
                :aria-valuenow="colWidths[i + 1]"
                :aria-label="`Resize ${COLS[i][1]} and ${COLS[i + 1][1]} columns`"
                @pointerdown="startColumnResize(i, $event)"
                @keydown="onResizeKeydown(i, $event)"
              />
            </div>
          </div>
        </div>

        <J3ScrollArea :ref="nameRowgroup" class="j3-ex-rows" :selectable="resolvedSelectable">
          <div class="j3-ex-rowgroup">
            <div v-if="!rowsList.length" role="row" aria-rowindex="2">
              <div role="gridcell" aria-colindex="1" :aria-colspan="visibleColCount">
                <J3EmptyState title="Folder is empty" :selectable="resolvedSelectable" />
              </div>
            </div>
            <template v-else v-for="entry in visibleEntries" :key="entry.key">
              <div
                v-if="entry.kind === 'group'"
                class="j3-ex-group-row"
                role="row"
                :aria-rowindex="entry.rowIndex"
              >
                <div role="rowheader" aria-colindex="1" :aria-colspan="visibleColCount">
                  <button
                    type="button"
                    class="j3-ex-group"
                    :aria-expanded="closedGroups.has(entry.name) ? 'false' : 'true'"
                    @click="toggleGroup(entry.name)"
                  >
                    <i class="j3-ex-triangle" aria-hidden="true" />
                    <span>{{ entry.name }}</span>
                  </button>
                </div>
              </div>
              <div
                v-else
                class="j3-ex-row"
                role="row"
                :aria-rowindex="entry.rowIndex"
                :tabindex="activeRowKey === entry.key ? 0 : -1"
                :aria-selected="isRowSelected(entry.key, entry.row) ? 'true' : 'false'"
                @focus="activeRowKey = entry.key"
                @click="pickRow(entry.row, $event)"
                @dblclick="emit('open', entry.row)"
                @keydown="onRowKeydown($event, entry.row)"
                @pointerdown.passive="multiSelect ? ms.onRowPointerDown($event, rowKey(entry.row)) : undefined"
                @pointermove.passive="multiSelect ? ms.onRowPointerMove($event) : undefined"
                @pointerup="multiSelect ? ms.cancelHold() : undefined"
                @pointercancel="multiSelect ? ms.cancelHold() : undefined"
                @pointerleave="multiSelect ? ms.cancelHold() : undefined"
                @contextmenu="multiSelect ? ms.onRowContextMenu($event) : undefined"
              >
                <span role="gridcell" :aria-colindex="colAriaIndex(0)" class="j3-ex-cell-name">
                  <J3Checkbox
                    v-if="multiSelect"
                    class="j3-ex-ms-check"
                    :aria-label="`Select ${entry.row.name}`"
                    :model-value="ms.isSelected(rowKey(entry.row))"
                    :selectable="resolvedSelectable"
                    v-bind="ms.checkboxAttrs(rowKey(entry.row))"
                  />
                  <svg
                    :class="['j3-ex-glyph', 'j3-ex-kind', `j3-ex-kind--${entry.row.kind || 'file'}`]"
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                  >
                    <path :d="glyphPath(rowKindGlyph(entry.row.kind))" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <span class="j3-ex-ellipsis">{{ entry.row.name }}</span>
                </span>
                <span role="gridcell" :aria-colindex="colAriaIndex(1)" class="j3-ex-ellipsis">{{ entry.row.date || "" }}</span>
                <span role="gridcell" :aria-colindex="colAriaIndex(2)" class="j3-ex-ellipsis">{{ entry.row.type || "" }}</span>
                <span role="gridcell" :aria-colindex="colAriaIndex(3)" class="j3-ex-cell-num j3-ex-ellipsis">{{ entry.row.size || "" }}</span>
              </div>
            </template>
          </div>
        </J3ScrollArea>
        </div>
      </div>
    </div>

    <footer class="j3-ex-status" role="status">
      <span>{{ countText(total ?? rowsList.length, "item") }}</span>
      <span v-if="multiSelect && ms.selected.value.length">{{ countText(ms.selected.value.length, "item selected") }}</span>
      <span v-else-if="chosenRow">{{ countText(1, "item selected") }}{{ chosenRow.size ? `  ${chosenRow.size}` : "" }}</span>
    </footer>
  </div>

  <div
    v-else
    class="j3-files-shell"
    data-j3-cmp="J3FileBrowser"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <div v-if="$slots.bar" class="j3-files-bar">
      <slot name="bar" />
    </div>
    <J3Splitter
      v-model="ratio"
      :stack="stack"
      :selectable="resolvedSelectable"
      class="j3-files"
    >
      <template #first>
        <div class="j3-files-side">
          <nav v-if="placesList.length" class="j3-files-places" aria-label="Pinned">
            <small>Pinned</small>
            <button
              v-for="(place, i) in placesList"
              :key="`${i}:${entryLabel(place)}`"
              type="button"
              @click="emit('place', place)"
            >{{ entryLabel(place) }}</button>
          </nav>
          <small v-if="treeLabel" class="j3-files-heading">{{ treeLabel }}</small>
          <J3Tree
            label="Files"
            :items="items ?? []"
            :model-value="modelValue"
            :expanded="expanded"
            :selectable="resolvedSelectable"
            @update:model-value="emit('update:modelValue', $event)"
            @update:expanded="emit('update:expanded', $event)"
            @select="onTreeSelect"
          />
        </div>
      </template>
      <template #second>
        <slot name="detail" :id="modelValue">
          <J3EmptyState title="Select a file" message="Choose a file to see its contents." :selectable="resolvedSelectable" />
        </slot>
      </template>
    </J3Splitter>
    <footer v-if="footer" class="j3-files-footer" role="status">{{ footer }}</footer>
  </div>
</template>
