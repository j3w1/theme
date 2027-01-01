<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import J3ScrollArea from "./J3ScrollArea.vue";
import {
  VIRTUAL, indexOffset, itemKeyOf, itemText, overscanRows, rowHeight, virtualListDefaults, virtualWindow,
  type J3VirtualListAlign, type J3VirtualListEvents, type J3VirtualListProps, type J3VirtualListRange, type J3VirtualListSlots,
} from "../metadata/virtual-list";

export type { J3VirtualListAlign, J3VirtualListKey, J3VirtualListProps, J3VirtualListRange } from "../metadata/virtual-list";

// Load the multi-select engine on demand so J3VirtualList keeps its 10 KB single-import budget when off (default).
const J3VirtualListMultiSelect = defineAsyncComponent(() => import("../primitives/J3VirtualListMultiSelect.vue"));

const props = withDefaults(defineProps<J3VirtualListProps>(), virtualListDefaults);
const emit = defineEmits<J3VirtualListEvents>();
defineSlots<J3VirtualListSlots>();
const selectable = useSelectable("content", () => props.selectable);
const area = useTemplateRef<InstanceType<typeof J3ScrollArea>>("area");
const msRef = useTemplateRef<{ view: HTMLElement | null; measure(): void; scrollToIndex(index: number, align?: J3VirtualListAlign): void }>("msRef");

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

const view = computed(() => (props.multiSelect ? msRef.value?.view ?? null : area.value?.view ?? null));

function sync() {
  const v = area.value?.view ?? null;
  if (!v) return;
  offset.value = v.scrollTop;
  viewport.value = v.clientHeight;
}

function measure() {
  if (props.multiSelect) {
    msRef.value?.measure();
    return;
  }
  area.value?.measure();
  sync();
}

function onScroll(event: Event) {
  if (event.target === area.value?.view) sync();
}

function scrollToIndex(index: number, align: J3VirtualListAlign = "start") {
  if (props.multiSelect) {
    msRef.value?.scrollToIndex(index, align);
    return;
  }
  const v = area.value?.view ?? null;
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
  if (props.multiSelect) return;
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
  if (!props.multiSelect && typeof ResizeObserver === "function" && area.value?.view) {
    observer = new ResizeObserver(sync);
    observer.observe(area.value.view);
  }
  sync();
  report();
});
onBeforeUnmount(() => observer?.disconnect());

defineExpose({ view, measure, scrollToIndex });
</script>

<template>
  <J3VirtualListMultiSelect
    v-if="multiSelect"
    ref="msRef"
    v-bind="props"
    @range="emit('range', $event)"
    @update:selected="emit('update:selected', $event)"
  >
    <template v-if="$slots.item" #item="scope"><slot name="item" v-bind="scope" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
    <template v-if="$slots.selectionActions" #selectionActions="scope"><slot name="selectionActions" v-bind="scope" /></template>
  </J3VirtualListMultiSelect>
  <div
    v-else
    class="j3-virtual-list"
    data-j3-cmp="J3VirtualList"
    :data-j3-selectable="String(selectable)"
    :style="fixed !== undefined ? { height: fixed + 'px' } : undefined"
    @scroll.capture.passive="onScroll"
  >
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
          class="j3-virtual-list-row"
          role="listitem"
          :aria-setsize="count"
          :aria-posinset="row.index + 1"
          :style="{ top: row.index * size + 'px', height: size + 'px' }"
        >
          <slot name="item" :item="row.item" :index="row.index">{{ itemText(row.item) }}</slot>
        </div>
      </div>
      <div v-else class="j3-virtual-list-empty">
        <slot name="empty">{{ VIRTUAL.empty }}</slot>
      </div>
    </J3ScrollArea>
  </div>
</template>
