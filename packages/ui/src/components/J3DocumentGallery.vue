<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, provide, ref, watch } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import {
  documentGalleryDefaults,
  type J3DocumentCardView,
  type J3DocumentGalleryEvents,
  type J3DocumentGalleryItem,
  type J3DocumentGalleryProps,
  type J3DocumentGallerySlots,
} from "../metadata/document-card";
import { numberText } from "../metadata/number-field";
import { effectiveDocumentDisplay, J3Card, matchesDocumentQuery } from "../primitives/document-surface";
import { useMultiSelect } from "../primitives/multi-select";
import J3Button from "./J3Button.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3DocumentCard from "./J3DocumentCard.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Segmented from "./J3Segmented.vue";
import J3Select from "./J3Select.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3DocumentGallery" });

export type {
  J3DocumentGalleryBulkPayload,
  J3DocumentGalleryEvents,
  J3DocumentGalleryItem,
  J3DocumentGalleryProps,
  J3DocumentGallerySlots,
} from "../metadata/document-card";

const props = withDefaults(defineProps<J3DocumentGalleryProps>(), documentGalleryDefaults);
const emit = defineEmits<J3DocumentGalleryEvents>();
defineSlots<J3DocumentGallerySlots>();

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);

const TYPES: readonly string[] = ["All", "PDF", "PNG", "JPG", "XLSX", "TEXT"];
const STATUSES: readonly string[] = ["All", "Matched", "Awaiting", "Superseded"];
const VIEWS: readonly J3DocumentCardView[] = ["grid", "list"];

const curView = ref<J3DocumentCardView>(props.view === "list" ? "list" : "grid");
const query = ref("");
const typeFilter = ref("All");
const statusFilter = ref("All");
const scrollTop = ref(0);
const focusedIdx = ref(0);
const scroller = ref<InstanceType<typeof J3ScrollArea> | null>(null);

watch(
  () => props.view,
  (next) => {
    if (next === "grid" || next === "list") curView.value = next;
  },
);

const filtered = computed<readonly J3DocumentGalleryItem[]>(() => {
  return (props.items ?? []).filter((item) => {
    const displayed = effectiveDocumentDisplay(item);
    if (typeFilter.value !== "All" && displayed.type !== typeFilter.value) return false;
    if (statusFilter.value === "Matched" && (displayed.isSuperseded || displayed.status !== "ok")) return false;
    if (statusFilter.value === "Awaiting" && (displayed.isSuperseded || (displayed.status !== "waiting" && displayed.status !== "warning"))) {
      return false;
    }
    if (statusFilter.value === "Superseded" && !displayed.isSuperseded) return false;
    if (query.value) {
      const hay = [displayed.title, item.parties, item.date, displayed.type, item.account, displayed.statusText]
        .filter(Boolean)
        .join(" ");
      if (!matchesDocumentQuery(hay, query.value)) return false;
    }
    return true;
  });
});

const canSelect = computed(() => Boolean(props.multiSelect || props.selected !== undefined));
const filteredIds = computed<string[]>(() => filtered.value.map((item) => item.id));
const ms = useMultiSelect<string>({
  enabled: () => canSelect.value,
  keys: () => filteredIds.value,
  modelValue: () => props.selected,
  pruneWhen: () => Boolean(props.multiSelect) || Boolean(query.value) || typeFilter.value !== "All" || statusFilter.value !== "All",
  onChange: (next) => emit("update:selected", next),
});
const sel = ms.selected;
let pendingShift = false;
let lastOpenWasKeyboard = false;

function toggleSelect(id: string | undefined): void {
  if (!id || !canSelect.value) return;
  const shiftKey = pendingShift;
  pendingShift = false;
  ms.toggle(id, { shiftKey });
}

function clearSelection(): void {
  ms.clear();
}

function onCardOpen(item: J3DocumentGalleryItem, index: number): void {
  focusedIdx.value = index;
  const fromKeyboard = lastOpenWasKeyboard;
  lastOpenWasKeyboard = false;
  if (props.multiSelect && ms.selecting.value && !fromKeyboard) {
    const shiftKey = pendingShift;
    pendingShift = false;
    ms.toggle(item.id, { shiftKey });
    return;
  }
  emit("open", item);
}

function onSearchUpdate(next: string): void {
  query.value = next;
  scrollTop.value = 0;
}

function onTypeUpdate(next: string): void {
  typeFilter.value = next;
  scrollTop.value = 0;
}

function onStatusUpdate(next: string): void {
  statusFilter.value = next;
  scrollTop.value = 0;
}

function onViewUpdate(next: string | number): void {
  const view: J3DocumentCardView = next === "list" ? "list" : "grid";
  curView.value = view;
  scrollTop.value = 0;
  emit("update:view", view);
}

// Keep the visible slice and the rendered grid on the same column and row metrics.
const width = ref(640);
const cols = computed(() => (curView.value === "list" ? 1 : Math.max(1, Math.min(3, Math.floor((width.value - 16) / 230)))));
const rowH = computed(() => (curView.value === "list" ? (width.value < 440 ? 212 : 148) : 286));
const safeHeight = computed(() => (typeof props.height === "number" && Number.isFinite(props.height) && props.height > 0 ? props.height : 420));

let observer: ResizeObserver | null = null;
let scrollTarget: HTMLElement | null = null;

function onViewScroll(): void {
  if (scrollTarget) scrollTop.value = scrollTarget.scrollTop;
}

watch(
  scroller,
  (node) => {
    observer?.disconnect();
    observer = null;
    if (scrollTarget) {
      scrollTarget.removeEventListener("scroll", onViewScroll);
      scrollTarget = null;
    }
    const viewEl = node?.view;
    if (!viewEl) {
      scrollTop.value = 0;
      return;
    }
    scrollTarget = viewEl;
    scrollTop.value = viewEl.scrollTop;
    if (viewEl.clientWidth > 0) width.value = viewEl.clientWidth;
    viewEl.addEventListener("scroll", onViewScroll, { passive: true });
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(([entry]) => {
        if (entry) width.value = entry.contentRect.width;
      });
      observer.observe(viewEl);
    }
  },
  { flush: "post" },
);
onBeforeUnmount(() => {
  observer?.disconnect();
  if (scrollTarget) {
    scrollTarget.removeEventListener("scroll", onViewScroll);
    scrollTarget = null;
  }
});

watch([query, typeFilter, statusFilter, curView], () => {
  focusedIdx.value = 0;
  const viewEl = scroller.value?.view;
  if (viewEl) viewEl.scrollTop = 0;
});

const totalRows = computed(() => Math.ceil(filtered.value.length / cols.value));
const startRow = computed(() => Math.max(0, Math.floor(scrollTop.value / rowH.value) - 2));
const endRow = computed(() => Math.min(totalRows.value, Math.ceil((scrollTop.value + safeHeight.value) / rowH.value) + 2));
const totalHeight = computed(() => totalRows.value * rowH.value);

watch([totalHeight, safeHeight], () => {
  const maxScroll = Math.max(0, totalHeight.value - safeHeight.value);
  if (scrollTop.value > maxScroll) {
    scrollTop.value = maxScroll;
    if (scrollTarget) scrollTarget.scrollTop = maxScroll;
  }
});

const visibleSlice = computed(() => {
  const from = startRow.value * cols.value;
  const to = Math.min(filtered.value.length, endRow.value * cols.value);
  return filtered.value.slice(from, to).map((item, i) => ({ item, index: from + i }));
});

const windowStyle = computed(() => ({
  transform: `translateY(${startRow.value * rowH.value}px)`,
  gridTemplateColumns: `repeat(${cols.value}, minmax(0, 1fr))`,
  gridAutoRows: `${rowH.value - 8}px`,
}));

function cardFocusAttrs(item: J3DocumentGalleryItem, index: number): Record<string, unknown> {
  return {
    onFocus: () => {
      focusedIdx.value = index;
    },
    onClickCapture: (event: MouseEvent) => {
      if (event.shiftKey || event.detail !== 0) pendingShift = event.shiftKey;
      lastOpenWasKeyboard = false;
      // Consume the synthetic click immediately after a touch long-press so it does not deselect or open the card.
      if (canSelect.value && ms.consumeLongPressClick(event, item.id)) return;
    },
    onKeydownCapture: (event: KeyboardEvent) => {
      if (canSelect.value && event.key === "Escape" && ms.selecting.value) {
        event.preventDefault();
        event.stopPropagation();
        ms.clear();
        return;
      }
      if (event.key === "Enter") {
        lastOpenWasKeyboard = true;
      }
      if (event.key === " " || event.code === "Space") {
        pendingShift = event.shiftKey;
      }
    },
    onPointerdown: (event: PointerEvent) => {
      if (canSelect.value) ms.onRowPointerDown(event, item.id);
    },
    onPointermove: (event: PointerEvent) => {
      if (canSelect.value) ms.onRowPointerMove(event);
    },
    onPointerup: () => {
      if (canSelect.value) ms.cancelHold();
    },
    onPointercancel: () => {
      if (canSelect.value) ms.cancelHold();
    },
    onPointerleave: () => {
      if (canSelect.value) ms.cancelHold();
    },
    onContextmenu: (event: Event) => {
      if (canSelect.value) ms.onRowContextMenu(event);
    },
  };
}

function onGridKeydown(event: KeyboardEvent): void {
  const len = filtered.value.length;
  if (!len) return;
  const step = curView.value === "grid" ? cols.value : 1;
  let next = focusedIdx.value;
  if (event.key === "ArrowRight") next = Math.min(len - 1, next + 1);
  else if (event.key === "ArrowLeft") next = Math.max(0, next - 1);
  else if (event.key === "ArrowDown") next = Math.min(len - 1, next + step);
  else if (event.key === "ArrowUp") next = Math.max(0, next - step);
  else return;
  event.preventDefault();
  focusedIdx.value = next;
  void nextTick(() => {
    scroller.value?.view?.querySelector<HTMLElement>(".j3-doc-card--active")?.focus({ preventScroll: true });
  });
  const row = Math.floor(next / cols.value);
  const viewEl = scroller.value?.view;
  if (viewEl) {
    const y = row * rowH.value;
    if (y < viewEl.scrollTop) viewEl.scrollTop = y;
    else if (y + rowH.value > viewEl.scrollTop + safeHeight.value) viewEl.scrollTop = y + rowH.value - safeHeight.value;
  }
}
</script>

<template>
  <J3Card
    v-if="loading"
    class="j3-doc-gallery j3-doc-gallery--loading"
    data-j3-cmp="J3DocumentGallery"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <J3Skeleton :lines="2" label="Loading" :selectable="scopedSelection" />
  </J3Card>

  <J3Card
    v-else-if="error"
    class="j3-doc-gallery j3-doc-gallery--error"
    data-j3-cmp="J3DocumentGallery"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <J3ErrorState
      title="Documents unavailable"
      :message="error"
      retry
      :selectable="scopedSelection"
      @retry="emit('retry')"
    />
  </J3Card>

  <J3Card
    v-else
    :class="['j3-doc-gallery', { 'j3-doc-gallery--multi-select': canSelect, 'j3-doc-gallery--selecting': canSelect && ms.selecting.value }]"
    data-j3-cmp="J3DocumentGallery"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
    v-bind="ms.containerAttrs()"
  >
    <div class="j3-doc-gallery-head j3-ms-head">
      <div
        :class="['j3-doc-gallery-toolbar', { 'j3-ms-toolbar--hidden': canSelect && (ms.selecting.value || sel.length) }]"
        :inert="(canSelect && (ms.selecting.value || sel.length)) || undefined"
      >
      <J3SearchField
        label="Filter documents"
        placeholder="Find documents"
        :model-value="query"
        :count="filtered.length"
        :selectable="scopedSelection"
        @update:model-value="onSearchUpdate"
      />
      <J3Select
        class="j3-doc-gallery-type"
        label="Type"
        :model-value="typeFilter"
        :options="TYPES"
        :selectable="scopedSelection"
        @update:model-value="onTypeUpdate($event)"
      />
      <J3Select
        class="j3-doc-gallery-status"
        label="Status"
        :model-value="statusFilter"
        :options="STATUSES"
        :selectable="scopedSelection"
        @update:model-value="onStatusUpdate($event)"
      />
      <J3Segmented
        label="Gallery layout"
        :model-value="curView"
        :items="VIEWS"
        :selectable="scopedSelection"
        @update:model-value="onViewUpdate"
      />
      </div>

      <span v-if="canSelect" class="j3-ms-sr" role="status" aria-live="polite" aria-atomic="true">{{ ms.announcement.value }}</span>

      <div v-if="canSelect && (ms.selecting.value || sel.length)" class="j3-doc-gallery-bulk" role="toolbar" aria-label="Selection actions">
        <J3Checkbox
          v-if="multiSelect"
          class="j3-ms-bar-all"
          :model-value="ms.allSelected.value"
          :indeterminate="ms.someSelected.value"
          :disabled="!ms.selectableKeys.value.length"
          label="Select all"
          :selectable="scopedSelection"
          @update:model-value="ms.toggleAll($event)"
        />
        <span>{{ `${numberText(sel.length)} selected` }}</span>
        <slot name="selectionActions" :selected="sel" :clear="clearSelection">
          <J3Button
            class="j3-doc-gallery-compare"
            variant="secondary"
            :disabled="sel.length < 2"
            :selectable="scopedSelection"
            @click="emit('bulk', { action: 'compare', ids: [...sel] })"
          >Compare selected</J3Button>
        </slot>
        <J3Button
          class="j3-doc-gallery-clear"
          variant="tertiary"
          :selectable="scopedSelection"
          @click="clearSelection"
        >Clear</J3Button>
      </div>
    </div>

    <J3ScrollArea
      v-if="filtered.length"
      ref="scroller"
      class="j3-doc-gallery-scroll"
      :label="label"
      :style="{ height: `${safeHeight}px` }"
      :selectable="scopedSelection"
    >
      <div
        class="j3-doc-gallery-spacer"
        :style="{ height: `${totalHeight}px` }"
        @keydown="onGridKeydown"
      >
        <div
          :class="['j3-doc-gallery-window', `j3-doc-gallery-window--${curView}`]"
          :style="windowStyle"
        >
          <J3DocumentCard
            v-for="{ item, index } in visibleSlice"
            :key="item.id || index"
            :id="item.id"
            :type="item.type"
            :title="item.title"
            :parties="item.parties"
            :date="item.date"
            :account="item.account"
            :amount="item.amount"
            :currency="item.currency"
            :status="item.status"
            :status-label="item.statusLabel"
            :superseded-by="item.supersededBy"
            :thumb="item.thumb"
            :redacted="item.redacted"
            :view="curView"
            :query="query"
            :selected="sel.includes(item.id)"
            :active="focusedIdx === index"
            :selectable="scopedSelection"
            v-bind="cardFocusAttrs(item, index)"
            @select="toggleSelect"
            @open="onCardOpen(item, index)"
          />
        </div>
      </div>
    </J3ScrollArea>

    <div v-else class="j3-doc-gallery-empty">
      <J3EmptyState
        title="No matching documents"
        message="Adjust the type or status filter, or clear your search."
        :selectable="scopedSelection"
      />
    </div>

    <div class="j3-doc-gallery-foot">
      <small>{{ `${numberText(filtered.length)} ${filtered.length === 1 ? "document" : "documents"}` }}</small>
      <small>Enter opens · Space selects · Hold eye to reveal thumbnail</small>
    </div>
  </J3Card>
</template>
