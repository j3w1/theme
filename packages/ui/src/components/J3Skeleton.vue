<script setup lang="ts">
import { computed } from "vue";
import { useLoadingLatch } from "../composables";
import { useSelectable } from "../config";
import {
  SKELETON_LINE_WIDTHS,
  skeletonDefaults,
  skeletonLineCount,
  type J3SkeletonProps,
  type J3SkeletonSlots,
} from "../metadata/progress";

export type { J3SkeletonProps, J3SkeletonSlots } from "../metadata/progress";

const props = withDefaults(defineProps<J3SkeletonProps>(), skeletonDefaults);
defineSlots<J3SkeletonSlots>();
const selectable = useSelectable("content", () => props.selectable);
const lineCount = computed(() => skeletonLineCount(props.lines));
const accessibleLabel = computed(() => props.label || "Loading");
const latchState = useLoadingLatch(
  () => (props.latch && props.loading !== undefined ? props.loading : false),
  { delay: 0 },
);
const showPlaceholder = computed(() => {
  if (props.loading === undefined) return true;
  return props.latch ? latchState.showSkeleton.value : props.loading;
});
const isRefreshing = computed(() => Boolean(props.latch && props.loading !== undefined && latchState.refreshing.value));
</script>

<template>
  <div
    v-if="showPlaceholder"
    :class="['j3-skeleton', { 'j3-skeleton--avatar': avatar }]"
    role="status"
    :aria-label="accessibleLabel"
    data-j3-cmp="J3Skeleton"
    :data-j3-selectable="String(selectable)"
  >
    <i v-if="avatar" class="j3-skeleton-avatar" aria-hidden="true" />
    <div class="j3-skeleton-lines">
      <span
        v-for="index in lineCount"
        :key="index"
        class="j3-skeleton-line"
        :style="{ width: `${SKELETON_LINE_WIDTHS[(index - 1) % SKELETON_LINE_WIDTHS.length]}%` }"
      />
    </div>
  </div>
  <slot v-else :refreshing="isRefreshing" />
</template>
