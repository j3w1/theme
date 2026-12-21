<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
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
} from "../metadata/file-browser";
import type { J3TreeItem } from "../metadata/tree";
import { J3Menu, toExplorerMenuItems, type J3MenuItem } from "../primitives/file-browser-menu";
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
} from "../metadata/file-browser";

const props = withDefaults(defineProps<J3FileBrowserProps>(), fileBrowserDefaults);
const emit = defineEmits<J3FileBrowserEvents>();
defineSlots<J3FileBrowserSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const ratio = ref(30);

type SortKey = "name" | "date" | "type" | "bytes";
const COLS: readonly (readonly [SortKey, string])[] = [
  ["name", "Name"],
  ["date", "Date modified"],
  ["type", "Type"],
  ["bytes", "Size"],
];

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

const sortState = ref<{ key: SortKey; dir: 1 | -1 }>({ key: "date", dir: -1 });
const closedGroups = ref<Set<string>>(new Set());
const colWidths = ref<number[]>([0, 140, 132, 76]);
const activeTab = ref(0);
const activePlace = ref("Home");

function glyphPath(name: string | undefined): string {
  return EX_GLYPHS[name ?? "file"] ?? EX_GLYPHS.file;
}

function entryLabel(entry: J3FileBrowserPlace | J3FileBrowserTab | J3FileBrowserPathSegment): string {
  return typeof entry === "string" ? entry : entry.label;
}

function rowKey(row: J3FileBrowserRow): string | number {
  return row.id ?? row.name;
}

function rowKindGlyph(kind: J3FileBrowserRow["kind"]): string {
  if (kind === "folder") return "folder";
  if (kind === "image") return "image";
  return "file";
}

function countText(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

const rowsList = computed(() => props.rows ?? []);
const tabsList = computed(() => props.tabs ?? []);
const pathList = computed(() => props.path ?? []);
const pinnedList = computed(() => props.pinned ?? []);
const placesList = computed(() => props.places ?? []);

const chosenRow = computed(() => rowsList.value.find((r) => rowKey(r) === props.selected));

const tabColumnsStyle = computed(() => ({
  "--_j3-ex-tab-columns": tabsList.value.length
    ? `repeat(${tabsList.value.length}, minmax(0, var(--_j3-ex-tab-track, 200px))) 24px`
    : "24px",
}));

const gridColsStyle = computed(() => ({
  "--_j3-ex-cols": `minmax(96px, 1fr) ${colWidths.value.slice(1).map((w) => `${w}px`).join(" ")}`,
}));

function compareRows(a: J3FileBrowserRow, b: J3FileBrowserRow): number {
  const k = sortState.value.key;
  const val = (r: J3FileBrowserRow): string | number => {
    if (k === "date" && r.time != null) return r.time;
    const raw = r[k];
    return raw ?? "";
  };
  const x = val(a);
  const y = val(b);
  const base = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
  return base * sortState.value.dir;
}

const groupedRows = computed(() => {
  const out: Array<{ name: string; rows: J3FileBrowserRow[] }> = [];
  for (const r of rowsList.value) {
    const groupName = r.group ?? "";
    let group = out.find((g) => g.name === groupName);
    if (!group) {
      group = { name: groupName, rows: [] };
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

function pickRow(row: J3FileBrowserRow): void {
  emit("update:selected", rowKey(row));
}

function onRowKeydown(event: KeyboardEvent, row: J3FileBrowserRow): void {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    pickRow(row);
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const current = event.currentTarget as HTMLElement | null;
    const container = current?.closest(".j3-ex-list");
    if (!container || !current) return;
    const all = Array.from(container.querySelectorAll<HTMLElement>(".j3-ex-row"));
    const idx = all.indexOf(current);
    if (idx < 0) return;
    const nextIdx = event.key === "ArrowDown" ? Math.min(all.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx !== idx) {
      event.preventDefault();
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
  if (pathList.value.length > 0) {
    event.preventDefault();
    emit("navigate", "Up");
  }
}

function onTabKeydown(event: KeyboardEvent, index: number): void {
  const count = tabsList.value.length;
  if (count <= 1) return;
  let next = -1;
  if (event.key === "ArrowRight") next = (index + 1) % count;
  else if (event.key === "ArrowLeft") next = (index - 1 + count) % count;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = count - 1;
  if (next < 0) return;
  event.preventDefault();
  activeTab.value = next;
  emit("tab", tabsList.value[next]);
  const tablist = (event.currentTarget as HTMLElement | null)?.closest('[role="tablist"]');
  const tabs = tablist?.querySelectorAll<HTMLElement>('[role="tab"]');
  tabs?.[next]?.focus();
}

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

let activeDragCleanup: (() => void) | null = null;

function startColumnResize(colIndex: number, event: PointerEvent): void {
  event.stopPropagation();
  activeDragCleanup?.();
  const handle = event.currentTarget as HTMLElement | null;
  const startX = event.clientX;
  const before = colWidths.value.slice();
  const pointerId = event.pointerId;
  handle?.setPointerCapture?.(pointerId);

  const onMove = (moveEvent: PointerEvent) => {
    const next = before.slice();
    next[colIndex] = Math.max(64, before[colIndex] + moveEvent.clientX - startX);
    colWidths.value = next;
  };
  const onKey = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key === "Escape") {
      colWidths.value = before;
      cleanup();
    }
  };
  const cleanup = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", cleanup);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    handle?.releasePointerCapture?.(pointerId);
    activeDragCleanup = null;
  };
  const onCancel = () => {
    colWidths.value = before;
    cleanup();
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", cleanup);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
  activeDragCleanup = cleanup;
}

onBeforeUnmount(() => {
  activeDragCleanup?.();
});

function onTreeModelUpdate(value: string | number): void {
  activePlace.value = "";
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

const LOCATIONS = [
  ["Home", "home"],
  ["Gallery", "gallery"],
] as const;
</script>

<template>
  <div
    v-if="explorer"
    class="j3-explorer"
    data-j3-cmp="J3FileBrowser"
    :data-j3-selectable="String(resolvedSelectable)"
    @keydown="onExplorerKeydown"
  >
    <div
      class="j3-ex-tabs"
      role="tablist"
      aria-label="Windows"
      :style="tabColumnsStyle"
    >
      <div
        v-for="(t, i) in tabsList"
        :key="typeof t === 'string' ? `${i}:${t}` : `${i}:${t.id ?? t.label}`"
        class="j3-ex-tab"
        role="tab"
        :aria-selected="activeTab === i ? 'true' : 'false'"
        :tabindex="activeTab === i ? 0 : -1"
        @click="activeTab = i; emit('tab', t)"
        @keydown="onTabKeydown($event, i)"
      >
        <svg class="j3-ex-glyph j3-ex-tab-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path :d="glyphPath(typeof t === 'string' ? 'folder' : (t.icon || 'folder'))" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="j3-ex-ellipsis">{{ entryLabel(t) }}</span>
        <button
          type="button"
          class="j3-ex-close"
          :aria-label="`Close ${entryLabel(t)}`"
          @click.stop="emit('command', 'Close tab')"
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
        class="j3-ex-tip"
      >
        <button
          type="button"
          class="j3-ex-cmd"
          :aria-label="navName"
          :disabled="navName === 'Forward'"
          @click="emit('navigate', navName)"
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
            @click="emit('navigate', seg)"
          >{{ entryLabel(seg) }}</button>
        </template>
        <svg class="j3-ex-glyph j3-ex-crumb-sep" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path :d="glyphPath('chev')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </nav>
    </div>

    <J3ScrollArea horizontal label="Commands" class="j3-ex-strip">
      <div class="j3-ex-commands" role="toolbar" aria-label="Commands">
        <J3Menu class="j3-ex-menu" label="New" :items="NEW_MENU_ITEMS" @select="onSelectNew" />
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Tooltip text="Cut" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Cut" :disabled="!chosenRow" @click="emit('command', 'Cut')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('cut')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Copy" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Copy" :disabled="!chosenRow" @click="emit('command', 'Copy')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('copy')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Paste" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Paste" :disabled="!clipboard" @click="emit('command', 'Paste')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('paste')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Rename" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Rename" :disabled="!chosenRow" @click="emit('command', 'Rename')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('rename')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Share" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Share" :disabled="!chosenRow" @click="emit('command', 'Share')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('share')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <J3Tooltip text="Delete" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="Delete" :disabled="!chosenRow" @click="emit('command', 'Delete')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('trash')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Menu class="j3-ex-menu" label="Sort" :items="SORT_MENU_ITEMS" @select="onSelectSort" />
        <J3Menu class="j3-ex-menu" label="View" :items="VIEW_MENU_ITEMS" @select="onSelectView" />
        <span class="j3-ex-sep" aria-hidden="true" />
        <J3Tooltip text="More" class="j3-ex-tip">
          <button type="button" class="j3-ex-cmd" aria-label="More" @click="emit('command', 'More')">
            <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path :d="glyphPath('more')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </J3Tooltip>
      </div>
    </J3ScrollArea>

    <div class="j3-ex-body">
      <nav class="j3-ex-pane" aria-label="Navigation">
        <J3ScrollArea label="Navigation pane">
          <strong class="j3-ex-tree-level">Locations</strong>
          <button
            v-for="[locName, locGlyph] in LOCATIONS"
            :key="locName"
            type="button"
            class="j3-ex-place"
            :aria-current="activePlace === locName ? 'page' : undefined"
            @click="activePlace = locName; emit('place', locName)"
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
          <template v-if="pinnedList.length">
            <span class="j3-ex-caption">Pinned</span>
            <button
              v-for="(pin, i) in pinnedList"
              :key="`${i}:${entryLabel(pin)}`"
              type="button"
              class="j3-ex-place j3-ex-place--pinned"
              @click="emit('place', pin)"
            >
              <svg class="j3-ex-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path :d="glyphPath(typeof pin === 'string' ? 'folder' : (pin.icon || 'folder'))" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span class="j3-ex-ellipsis">{{ entryLabel(pin) }}</span>
              <svg class="j3-ex-glyph j3-ex-pin" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path :d="glyphPath('pin')" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </template>
        </J3ScrollArea>
      </nav>

      <div
        class="j3-ex-list"
        role="grid"
        aria-label="Items"
        :aria-rowcount="rowsList.length + 1"
        :style="gridColsStyle"
      >
        <div class="j3-ex-head" role="row">
          <div
            v-for="([colKey, colTitle], i) in COLS"
            :key="colKey"
            role="columnheader"
            :aria-sort="sortState.key === colKey ? (sortState.dir > 0 ? 'ascending' : 'descending') : 'none'"
          >
            <button
              type="button"
              :class="['j3-ex-sort', { 'j3-ex-sort--num': colKey === 'bytes' }]"
              @click="sortBy(colKey)"
            >
              <span>{{ colTitle }}</span>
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
              aria-orientation="vertical"
              :aria-label="`Resize ${COLS[i + 1][1]}`"
              @pointerdown="startColumnResize(i + 1, $event)"
            />
          </div>
        </div>

        <J3ScrollArea label="Items list" class="j3-ex-rows">
          <J3EmptyState v-if="!rowsList.length" title="Folder is empty" />
          <template v-else v-for="group in groupedRows" :key="group.name || '__ungrouped'">
            <button
              v-if="group.name"
              type="button"
              class="j3-ex-group"
              :aria-expanded="closedGroups.has(group.name) ? 'false' : 'true'"
              @click="toggleGroup(group.name)"
            >
              <i class="j3-ex-triangle" aria-hidden="true" />
              <span>{{ group.name }}</span>
            </button>
            <template v-if="!closedGroups.has(group.name)">
              <div
                v-for="r in group.rows"
                :key="String(rowKey(r))"
                class="j3-ex-row"
                role="row"
                tabindex="0"
                :aria-selected="selected === rowKey(r) ? 'true' : 'false'"
                @click="pickRow(r)"
                @dblclick="emit('open', r)"
                @keydown="onRowKeydown($event, r)"
              >
                <span role="gridcell" class="j3-ex-cell-name">
                  <svg
                    :class="['j3-ex-glyph', 'j3-ex-kind', `j3-ex-kind--${r.kind || 'file'}`]"
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                  >
                    <path :d="glyphPath(rowKindGlyph(r.kind))" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <span class="j3-ex-ellipsis">{{ r.name }}</span>
                </span>
                <span role="gridcell" class="j3-ex-ellipsis">{{ r.date || "" }}</span>
                <span role="gridcell" class="j3-ex-ellipsis">{{ r.type || "" }}</span>
                <span role="gridcell" class="j3-ex-cell-num j3-ex-ellipsis">{{ r.size || "" }}</span>
              </div>
            </template>
          </template>
        </J3ScrollArea>
      </div>
    </div>

    <footer class="j3-ex-status" role="status">
      <span>{{ countText(total ?? rowsList.length, "item") }}</span>
      <span v-if="chosenRow">{{ countText(1, "item selected") }}{{ chosenRow.size ? `  ${chosenRow.size}` : "" }}</span>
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
          <J3EmptyState title="Select a file" message="Choose a file to see its contents." />
        </slot>
      </template>
    </J3Splitter>
    <footer v-if="footer" class="j3-files-footer" role="status">{{ footer }}</footer>
  </div>
</template>
