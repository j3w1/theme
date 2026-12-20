<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  filterLogItems,
  logItemLevel,
  logItemText,
  logLevelModifier,
  logLevelQuery,
  logLevelText,
  logLineNumber,
  logViewerDefaults,
  resolveLogHeight,
  type J3LogViewerEvents,
  type J3LogViewerItem,
  type J3LogViewerProps,
  type J3LogViewerSlots,
} from "../metadata/log-viewer";
import J3Match from "./J3Match.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Switch from "./J3Switch.vue";
import J3VirtualList from "./J3VirtualList.vue";

defineOptions({ name: "J3LogViewer" });

export type {
  J3LogLevel,
  J3LogViewerEvents,
  J3LogViewerItem,
  J3LogViewerItemObject,
  J3LogViewerProps,
  J3LogViewerSlots,
} from "../metadata/log-viewer";

const props = withDefaults(defineProps<J3LogViewerProps>(), logViewerDefaults);
const emit = defineEmits<J3LogViewerEvents>();
const slots = defineSlots<J3LogViewerSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const query = ref("");
const tail = ref(props.follow);
const list = useTemplateRef<InstanceType<typeof J3VirtualList>>("list");

const allItems = computed(() => props.items ?? []);
const rows = computed(() => filterLogItems(allItems.value, query.value));
const windowHeight = computed(() => resolveLogHeight(props.height));

let programmaticScroll = false;
let lastScrollTop = 0;
let resizeObserver: ResizeObserver | null = null;

function scrollToTail(): void {
  if (!rows.value.length) return;
  const view = list.value?.view ?? null;
  programmaticScroll = true;
  list.value?.scrollToIndex(rows.value.length - 1, "end");
  if (view) lastScrollTop = view.scrollTop;
  queueMicrotask(() => {
    programmaticScroll = false;
  });
}

function onFollowChange(next: boolean): void {
  tail.value = next;
  emit("update:follow", next);
}

function onViewportScroll(event: Event): void {
  const view = list.value?.view;
  if (!view || event.target !== view) return;
  const current = view.scrollTop;
  const maxScroll = view.scrollHeight - view.clientHeight;
  if (!programmaticScroll && tail.value && maxScroll > 0 && current < lastScrollTop && current < maxScroll - 2) {
    tail.value = false;
    emit("update:follow", false);
  }
  lastScrollTop = current;
}

watch(() => props.follow, (next) => {
  tail.value = next;
});

watch(
  [rows, tail, windowHeight, () => allItems.value.length],
  () => {
    if (tail.value) {
      void nextTick(scrollToTail);
    }
  },
  { immediate: true },
);

onMounted(() => {
  if (tail.value) {
    void nextTick(scrollToTail);
  }
  const view = list.value?.view;
  if (view && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      if (tail.value) {
        scrollToTail();
      }
    });
    resizeObserver.observe(view);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

function asLogItem(item: unknown): J3LogViewerItem {
  return item as J3LogViewerItem;
}
</script>

<template>
  <div
    class="j3-log-viewer"
    data-j3-cmp="J3LogViewer"
    :data-j3-selectable="String(resolvedSelectable)"
    @scroll.capture.passive="onViewportScroll"
  >
    <div class="j3-log-viewer-bar">
      <J3SearchField
        v-model="query"
        label="Filter log"
        placeholder="Filter log"
        :count="rows.length"
      />
      <J3Switch
        :model-value="tail"
        label="Follow tail"
        @update:model-value="onFollowChange"
      />
    </div>
    <J3VirtualList
      ref="list"
      class="j3-log-viewer-window"
      :items="rows"
      :height="windowHeight"
      label="Log"
      :selectable="selectable"
    >
      <template #item="{ item, index }">
        <slot v-if="slots.line" name="line" :item="asLogItem(item)" :index="index" />
        <div v-else class="j3-log-viewer-line">
          <small class="j3-log-viewer-index">{{ logLineNumber(index) }}</small>
          <span :class="['j3-log-viewer-level', logLevelModifier(logItemLevel(asLogItem(item)))]">
            <J3Match
              :text="logLevelText(asLogItem(item))"
              :query="logLevelQuery(asLogItem(item), query)"
              :selectable="selectable"
            />
          </span>
          <span class="j3-log-viewer-text">
            <J3Match
              :text="logItemText(asLogItem(item))"
              :query="query"
              :selectable="selectable"
            />
          </span>
        </div>
      </template>
    </J3VirtualList>
  </div>
</template>
