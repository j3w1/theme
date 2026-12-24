<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  SHEET_VIEWER_SHORTCUTS,
  sheetViewerDefaults,
  type J3SheetViewerEvents,
  type J3SheetViewerProps,
  type J3SheetViewerSlots,
} from "../metadata/sheet-viewer";
import { numberText } from "../primitives/money";
import { cellText, columnLetter, columnWidths, sheetGrid, sheetText, useSheet, useSheetWindow } from "../primitives/sheet";
import { useViewerFullscreen } from "../primitives/viewer";
import J3Button from "./J3Button.vue";
import J3Card from "./J3Card.vue";
import J3Chip from "./J3Chip.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3ShortcutsDialog from "./J3ShortcutsDialog.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Tabs from "./J3Tabs.vue";

defineOptions({ name: "J3SheetViewer" });

export type {
  J3Sheet,
  J3SheetRange,
  J3SheetSelection,
  J3SheetValue,
  J3SheetViewerEvents,
  J3SheetViewerProps,
  J3SheetViewerSlots,
} from "../metadata/sheet-viewer";

const props = withDefaults(defineProps<J3SheetViewerProps>(), sheetViewerDefaults);
const emit = defineEmits<J3SheetViewerEvents>();
defineSlots<J3SheetViewerSlots>();
const resolvedSelectable = useSelectable("content", () => props.selectable);

const id = useId();
const card = useTemplateRef<InstanceType<typeof J3Card>>("card");
const scroller = useTemplateRef<InstanceType<typeof J3ScrollArea>>("scroller");
const copy = useTemplateRef<InstanceType<typeof J3CopyButton>>("copy");
const root = computed<HTMLElement | null>(() => card.value?.$el ?? null);
const view = computed<HTMLElement | null>(() => scroller.value?.view ?? null);

const chosen = ref(0);
const sheets = computed(() => (Array.isArray(props.sheets) ? props.sheets : []));
const index = computed(() => (sheets.value[chosen.value] ? chosen.value : 0));
const grid = computed(() => sheetGrid(sheets.value[index.value]));
const tabs = computed(() => sheets.value.map((sheet, value) => ({ value, label: String(sheet?.name ?? "") })));

const { range, row: rowHeight, windowed, show } = useSheetWindow(() => grid.value?.rows.length ?? 0, view);
const { anchor, cursor, address, text, summary, handles, press, key, reveal, has } = useSheet({
  grid, root, view, show,
  sheet: () => `${index.value} ${grid.value?.name}`,
  select: selection => emit("select", selection),
});

const rows = computed(() => (grid.value?.rows ?? []).slice(range.value.start, range.value.end)
  .map((cells, i) => ({ cells, r: range.value.start + i })));
const widths = computed(() => (windowed.value && grid.value ? columnWidths(grid.value) : []));
// Row numbers above 999 need more than the 38 px number column.
const numbers = computed(() => {
  const length = numberText(grid.value?.rows.length ?? 0).length;
  return length > 3 ? { "--_j3-sheet-numbers": `max(38px, ${length} * var(--_j3-sheet-ch) + 9px)` } : undefined;
});
const allText = computed(() => (grid.value ? sheetText(grid.value) : ""));
const activeText = computed(() => {
  const { r, c } = cursor.value;
  return grid.value ? cellText(grid.value, grid.value.rows[r]?.[c] ?? "", c) : "";
});
const activeId = computed(() => {
  const { r, c } = cursor.value;
  return grid.value?.columns.length && r >= range.value.start && r < range.value.end ? `${id}-r${r}-${c}` : undefined;
});

const full = ref(false);
useViewerFullscreen(full, root, () => { full.value = false; });
const help = ref(false);
// The other states have no grid. Full screen and the sheet of shortcuts must not come back with it.
watch(() => !props.loading && !props.error && Boolean(grid.value), (shown) => { if (!shown) full.value = help.value = false; });

function choose(next: string | number): void {
  chosen.value = Number(next);
  void nextTick(reveal);
}

function onKeydown(event: KeyboardEvent): void {
  // In full screen Escape belongs to the shared full-screen helper.
  if (event.defaultPrevented || (full.value && event.key === "Escape")) return;
  // The shortcuts sheet sits inside the viewer, so its keys arrive here too: only ? acts, and closes it.
  if (help.value && event.key !== "?") return;
  if (key(event) || event.altKey || (event.target as Element).closest("input, textarea, [role=tablist]")) return;
  const name = event.key.toLowerCase();
  const mod = event.ctrlKey || event.metaKey;
  if (mod && name === "c" && !event.shiftKey && text.value) {
    event.preventDefault();
    (copy.value?.$el as HTMLElement | undefined)?.querySelector("button")?.click();
  } else if (!mod && name === "f") {
    event.preventDefault();
    full.value = !full.value;
  } else if (!mod && name === "?") {
    event.preventDefault();
    if (!event.repeat) help.value = !help.value;
  }
}

const rootAttrs = computed(() => ({
  role: "group", tabindex: 0, "aria-label": props.title, "aria-activedescendant": activeId.value, onKeydown,
}));

function onContextmenu(event: Event): void {
  // The long press that shows the handles would also open the browser's menu.
  if (handles.value) event.preventDefault();
}
</script>

<template>
  <J3Card
    v-if="loading"
    class="j3-sheet-viewer j3-sheet-viewer--loading"
    data-j3-cmp="J3SheetViewer"
    :selectable="resolvedSelectable"
  >
    <J3Skeleton :lines="2" :selectable="resolvedSelectable" />
  </J3Card>
  <J3Card
    v-else-if="error"
    class="j3-sheet-viewer j3-sheet-viewer--error"
    data-j3-cmp="J3SheetViewer"
    :selectable="resolvedSelectable"
  >
    <J3ErrorState title="Workbook unavailable" :message="error" retry :selectable="resolvedSelectable" @retry="emit('retry')" />
  </J3Card>
  <J3Card
    v-else-if="!grid"
    class="j3-sheet-viewer j3-sheet-viewer--empty"
    data-j3-cmp="J3SheetViewer"
    :selectable="resolvedSelectable"
  >
    <J3EmptyState title="Empty workbook" message="No sheets found in this file." :selectable="resolvedSelectable" />
  </J3Card>
  <J3Card
    v-else
    ref="card"
    :class="['j3-sheet-viewer', { 'j3-sheet-viewer--full': full }]"
    data-j3-cmp="J3SheetViewer"
    :selectable="resolvedSelectable"
    v-bind="rootAttrs"
  >
    <header class="j3-sheet-viewer-bar">
      <div class="j3-sheet-viewer-name">
        <J3Icon name="sheet" :size="14" />
        <strong class="j3-sheet-viewer-title">{{ title }}</strong>
      </div>
      <div class="j3-sheet-viewer-actions">
        <J3CopyButton ref="copy" label="Copy selection" :text="text" :disabled="!text" show-label />
        <J3CopyButton label="Copy sheet" :text="allText" show-label />
        <J3Button class="j3-sheet-viewer-help" variant="tertiary" aria-label="Keyboard shortcuts" aria-haspopup="dialog" aria-keyshortcuts="?" @click="help = true">?</J3Button>
        <J3Button class="j3-sheet-viewer-full" variant="tertiary" :aria-pressed="full" @click="full = !full">
          {{ full ? "Exit" : "Full screen" }}
        </J3Button>
      </div>
    </header>
    <div class="j3-sheet-viewer-cell">
      <J3Chip :label="address" />
      <span class="j3-sheet-viewer-value">{{ activeText }}</span>
    </div>
    <J3ScrollArea ref="scroller" class="j3-sheet-viewer-scroll" both :label="`${grid.name} grid`" :selectable="resolvedSelectable">
      <table
        :class="['j3-sheet-viewer-table', { 'j3-sheet-viewer-table--long': windowed, 'j3-sheet-viewer-table--lines': grid.rows.length < 6 }]"
        :style="numbers"
        role="grid"
        aria-readonly="true"
        aria-multiselectable="true"
        :aria-label="grid.name"
        :aria-rowcount="windowed ? grid.rows.length + 1 : undefined"
        @pointerdown="press"
        @contextmenu="onContextmenu"
      >
        <thead>
          <tr :aria-rowindex="windowed ? 1 : undefined">
            <th aria-label="Select all cells">#</th>
            <th
              v-for="(heading, c) in grid.columns"
              :key="c"
              scope="col"
              :class="{ 'j3-sheet-viewer-number': grid.numeric[c] }"
              :style="widths[c] ? { '--_j3-sheet-column': `calc(${widths[c]} * var(--_j3-sheet-ch) + 17px)` } : undefined"
            ><small class="j3-sheet-viewer-letter">{{ columnLetter(c) }}</small> {{ heading }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="range.start" class="j3-sheet-viewer-gap" aria-hidden="true">
            <td :colspan="grid.columns.length + 1" :style="{ height: `${range.start * rowHeight}px` }" />
          </tr>
          <tr v-for="{ cells, r } in rows" :key="r" v-bind="{ 'data-row': r }" :class="{ 'j3-sheet-viewer-row--zebra': grid.rows.length > 5 && r % 2 === 1 }" :aria-rowindex="windowed ? r + 2 : undefined">
            <th scope="row">{{ numberText(r + 1) }}</th>
            <td
              v-for="(_, c) in grid.columns"
              :id="`${id}-r${r}-${c}`"
              :key="c"
              role="gridcell"
              :aria-selected="has(r, c)"
              :class="{
                'j3-sheet-viewer-number': typeof cells[c] === 'number',
                'j3-sheet-viewer-active': r === cursor.r && c === cursor.c,
              }"
            >{{ cellText(grid, cells[c], c) }}<template v-if="handles"><span
              v-if="r === anchor.r && c === anchor.c"
              class="j3-sheet-viewer-handle"
              v-bind="{ 'data-edge': 'start' }"
              aria-hidden="true"
            /><span
              v-if="r === cursor.r && c === cursor.c"
              class="j3-sheet-viewer-handle"
              v-bind="{ 'data-edge': 'end' }"
              aria-hidden="true"
            /></template></td>
          </tr>
          <tr v-if="range.end < grid.rows.length" class="j3-sheet-viewer-gap" aria-hidden="true">
            <td :colspan="grid.columns.length + 1" :style="{ height: `${(grid.rows.length - range.end) * rowHeight}px` }" />
          </tr>
        </tbody>
      </table>
    </J3ScrollArea>
    <div class="j3-sheet-viewer-summary" role="status" aria-live="polite">
      <span v-for="part in summary" :key="part">{{ part }}</span>
    </div>
    <J3Tabs v-if="tabs.length > 1" label="Workbook sheets" :items="tabs" :model-value="index" @update:model-value="choose" />
    <J3ShortcutsDialog v-model:open="help" :items="SHEET_VIEWER_SHORTCUTS" :selectable="selectable" />
  </J3Card>
</template>
