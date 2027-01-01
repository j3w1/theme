<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { useMultiSelect } from "../primitives/multi-select";
import J3SelectionBar from "../primitives/J3SelectionBar.vue";
import J3Checkbox from "./J3Checkbox.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import {
  VIRTUAL, indexOffset, itemKeyOf, itemText, overscanRows, rowHeight, virtualListDefaults, virtualWindow,
  type J3VirtualListAlign, type J3VirtualListEvents, type J3VirtualListKey, type J3VirtualListProps, type J3VirtualListRange, type J3VirtualListSlots,
} from "../metadata/virtual-list";

export type { J3VirtualListAlign, J3VirtualListKey, J3VirtualListProps, J3VirtualListRange } from "../metadata/virtual-list";

const props = withDefaults(defineProps<J3VirtualListProps>(), virtualListDefaults);
const emit = defineEmits<J3VirtualListEvents>();
const slots = defineSlots<J3VirtualListSlots>();
const selectable = useSelectable("content", () => props.selectable);
const area = useTemplateRef<InstanceType<typeof J3ScrollArea>>("area");

const allKeys = computed<J3VirtualListKey[]>(() =>
  props.items.map((item, i) => itemKeyOf(item, i, props.itemKey)),
);
const disabledKeys = computed<ReadonlySet<J3VirtualListKey>>(() => {
  const out = new Set<J3VirtualListKey>();
  props.items.forEach((item, i) => {
    if (item !== null && typeof item === "object" && (item as Record<string, unknown>).disabled) {
      out.add(allKeys.value[i]!);
    }
  });
  return out;
});
const ms = useMultiSelect<J3VirtualListKey>({
  enabled: () => Boolean(props.multiSelect),
  keys: () => allKeys.value,
  disabledKeys: () => disabledKeys.value,
  modelValue: () => props.selected,
  onChange: (next) => emit("update:selected", next),
});

const size = computed(() => rowHeight(props.itemHeight));
const count = computed(() => props.items.length);
const fixed = computed(() => props.height !== undefined && Number.isFinite(props.height) && props.height >= 0 ? props.height : undefined);
// Before the first measurement (and on the server) the window assumes the given height or v1.38's 240 px.
const offset = ref(0);
const viewport = ref<number | null>(null);
const seen = computed(() => viewport.value ?? fixed.value ?? VIRTUAL.viewport);
const range = computed(() => virtualWindow({
  count: count.value, itemHeight: size.value, overscan: overscanRows(props.overscan), offset: offset.value, viewport: seen.value,
}));
const rows = computed(() => {
  const { start, end } = range.value;
  return props.items.slice(start, end).map((item, i) => ({ item, index: start + i, key: itemKeyOf(item, start + i, props.itemKey) }));
});

const view = computed(() => area.value?.view ?? null);

function sync() {
  const v = view.value;
  if (!v) return;
  offset.value = v.scrollTop;
  viewport.value = v.clientHeight;
}

function measure() {
  area.value?.measure();
  sync();
}

function onScroll(event: Event) {
  if (event.target === view.value) sync();
}

function scrollToIndex(index: number, align: J3VirtualListAlign = "start") {
  const v = view.value;
  if (!v || !count.value) return;
  sync();
  v.scrollTop = indexOffset(index, align, {
    count: count.value, itemHeight: size.value, offset: offset.value, viewport: seen.value,
  });
  sync();
}

let last: J3VirtualListRange | null = null;
let mounted = false;
function report() {
  const { start, end } = range.value;
  if (!mounted || (last && last.start === start && last.end === end)) return;
  last = { start, end };
  emit("range", { start, end });
}
watch(range, report);
// A shorter list clamps the scroll offset; read it back once the spacer has shrunk.
watch(count, () => nextTick(sync));

let observer: ResizeObserver | undefined;
onMounted(() => {
  mounted = true;
  if (typeof ResizeObserver === "function" && view.value) {
    observer = new ResizeObserver(sync);
    observer.observe(view.value);
  }
  sync();
  report();
});
onBeforeUnmount(() => observer?.disconnect());

defineExpose({ view, measure, scrollToIndex });
</script>

<template>
  <div
    :class="['j3-virtual-list', { 'j3-virtual-list--multi-select': multiSelect, 'j3-virtual-list--selecting': multiSelect && ms.selecting.value }]"
    data-j3-cmp="J3VirtualList"
    :data-j3-selectable="String(selectable)"
    :style="fixed !== undefined ? { height: fixed + 'px' } : undefined"
    @scroll.capture.passive="onScroll"
    @keydown="ms.onContainerKeydown"
  >
    <J3SelectionBar
      v-if="multiSelect"
      :open="ms.selecting.value"
      :count-label="ms.countLabel.value"
      :announcement="ms.announcement.value"
      :all-selected="ms.allSelected.value"
      :some-selected="ms.someSelected.value"
      :empty="!ms.selectableKeys.value.length"
      :selectable="selectable"
      @toggle-all="ms.toggleAll"
      @done="ms.clear"
    >
      <slot v-if="slots.selectionActions" name="selectionActions" :selected="ms.selected.value" :clear="ms.clear" />
    </J3SelectionBar>
    <J3ScrollArea ref="area" :label="label" :selectable="selectable">
      <div
        v-if="count"
        class="j3-virtual-list-rows"
        role="list"
        :style="{ height: count * size + 'px' }"
      >
        <div
          v-for="row in rows"
          :key="row.key"
          :class="['j3-virtual-list-row', { 'j3-virtual-list-row--selected': multiSelect && ms.isSelected(row.key) }]"
          role="listitem"
          :aria-setsize="count"
          :aria-posinset="row.index + 1"
          :aria-selected="multiSelect ? (ms.isSelected(row.key) ? 'true' : 'false') : undefined"
          :style="{ top: row.index * size + 'px', height: size + 'px' }"
          @click="multiSelect ? ms.onRowClick($event, row.key) : undefined"
          @keydown="multiSelect ? ms.onRowKeydown($event, row.key) : undefined"
          @pointerdown.passive="multiSelect ? ms.onRowPointerDown($event, row.key) : undefined"
          @pointermove.passive="multiSelect ? ms.onRowPointerMove($event) : undefined"
          @pointerup="multiSelect ? ms.cancelHold() : undefined"
          @pointercancel="multiSelect ? ms.cancelHold() : undefined"
          @pointerleave="multiSelect ? ms.cancelHold() : undefined"
          @contextmenu="multiSelect ? ms.onRowContextMenu($event) : undefined"
        >
          <J3Checkbox
            v-if="multiSelect"
            class="j3-virtual-list-check"
            :aria-label="`Select ${itemText(row.item)}`"
            :model-value="ms.isSelected(row.key)"
            :disabled="disabledKeys.has(row.key)"
            :selectable="selectable"
            @click="ms.onCheckboxClick($event, row.key)"
            @keydown.capture="ms.onCheckboxKeydown($event, row.key)"
          />
          <slot name="item" :item="row.item" :index="row.index">{{ itemText(row.item) }}</slot>
        </div>
      </div>
      <div v-else class="j3-virtual-list-empty">
        <slot name="empty">{{ VIRTUAL.empty }}</slot>
      </div>
    </J3ScrollArea>
  </div>
</template>
