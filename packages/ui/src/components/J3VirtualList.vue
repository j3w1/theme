<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import J3ScrollArea from "./J3ScrollArea.vue";
import {
  VIRTUAL, indexOffset, itemKeyOf, itemText, overscanRows, rowHeight, virtualListDefaults, virtualWindow,
  type J3VirtualListAlign, type J3VirtualListEvents, type J3VirtualListProps, type J3VirtualListRange, type J3VirtualListSlots,
} from "../metadata/virtual-list";

export type { J3VirtualListAlign, J3VirtualListKey, J3VirtualListProps, J3VirtualListRange } from "../metadata/virtual-list";

const props = withDefaults(defineProps<J3VirtualListProps>(), virtualListDefaults);
const emit = defineEmits<J3VirtualListEvents>();
defineSlots<J3VirtualListSlots>();
const selectable = useSelectable("content", () => props.selectable);
const area = useTemplateRef<InstanceType<typeof J3ScrollArea>>("area");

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
const zebra = computed(() => count.value >= VIRTUAL.zebraFrom);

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
    class="j3-virtual-list"
    data-j3-cmp="J3VirtualList"
    :data-j3-selectable="String(selectable)"
    :style="fixed !== undefined ? { height: fixed + 'px' } : undefined"
    @scroll.capture.passive="onScroll"
  >
    <J3ScrollArea ref="area" :label="label" :selectable="selectable">
      <div
        v-if="count"
        :class="['j3-virtual-list-rows', zebra ? 'j3-virtual-list-rows--zebra' : 'j3-virtual-list-rows--lined']"
        role="list"
        :style="{ height: count * size + 'px' }"
      >
        <div
          v-for="row in rows"
          :key="row.key"
          :class="['j3-virtual-list-row', {
            'j3-virtual-list-row--even': row.index % 2 === 1,
            'j3-virtual-list-row--last': row.index === count - 1,
          }]"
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
