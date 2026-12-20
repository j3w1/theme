<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Status from "./J3Status.vue";
import {
  clampProgress,
  progressDefaults,
  progressDoneCount,
  progressItemState,
  progressWithUnit,
  type J3ProgressEvents,
  type J3ProgressItem,
  type J3ProgressProps,
  type J3ProgressSlots,
} from "../metadata/progress";
import { textOf } from "../metadata/text";

export type { J3ProgressEvents, J3ProgressItem, J3ProgressProps, J3ProgressSlots } from "../metadata/progress";

const props = withDefaults(defineProps<J3ProgressProps>(), progressDefaults);
const emit = defineEmits<J3ProgressEvents>();
defineSlots<J3ProgressSlots>();

const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const isItemsArray = computed(() => Array.isArray(props.items));
const itemList = computed(() => (isItemsArray.value ? props.items! : []));
const hasItems = computed(() => itemList.value.length > 0);
const isExplicitEmptyItems = computed(
  () => isItemsArray.value && itemList.value.length === 0 && props.value === undefined,
);
const useItems = computed(() => hasItems.value || isExplicitEmptyItems.value);

const effectiveMax = computed(() => {
  if (useItems.value) return itemList.value.length;
  return typeof props.max === "number" && Number.isFinite(props.max) && props.max > 0 ? props.max : 100;
});

const progressValue = computed<number | undefined>(() => {
  if (hasItems.value) return clampProgress(progressDoneCount(itemList.value), effectiveMax.value, 0);
  if (isExplicitEmptyItems.value) return 0;
  if (typeof props.value === "number" && Number.isFinite(props.value)) {
    return clampProgress(props.value, effectiveMax.value, 0);
  }
  return undefined;
});

const determinate = computed(() => progressValue.value !== undefined);

const ratio = computed(() => {
  if (!determinate.value || effectiveMax.value <= 0) return 0;
  return clampProgress(progressValue.value! / effectiveMax.value, 1, 0);
});

const readout = computed(() => {
  if (!determinate.value) return props.loadingText;
  const val = progressValue.value!;
  if (useItems.value) {
    return `${textOf(val, config.value.locale)}/${textOf(effectiveMax.value, config.value.locale)} ${props.label || "sent"}`;
  }
  const displayValue = (props.unit ?? "").trim() === "%" ? Math.round(ratio.value * 100) : val;
  return progressWithUnit(displayValue, props.unit, config.value.locale);
});

const fillStyle = computed(() => {
  if (!determinate.value) return undefined;
  return { width: `${ratio.value * 100}%` };
});

const barLabel = computed(() => props.label || props.caption || "Progress");

function itemKey(item: J3ProgressItem, index: number): string | number {
  return item.id ?? item.key ?? index;
}
</script>

<template>
  <div
    :class="['j3-progress', { 'j3-progress--caption': Boolean(caption) }]"
    data-j3-cmp="J3Progress"
    :data-j3-selectable="String(selectable)"
  >
    <template v-if="caption">
      <div class="j3-progress-head">
        <span>{{ caption }}</span>
        <small aria-hidden="true">{{ readout }}</small>
      </div>
      <div
        :class="['j3-progress-track', { 'j3-progress-track--determinate': determinate }]"
        role="progressbar"
        :aria-label="barLabel"
        :aria-valuemin="0"
        :aria-valuemax="effectiveMax"
        :aria-valuenow="determinate ? progressValue : undefined"
        :aria-valuetext="determinate ? undefined : loadingText"
      >
        <i class="j3-progress-fill" :style="fillStyle" />
      </div>
    </template>
    <div v-else class="j3-progress-line">
      <div
        :class="['j3-progress-track', { 'j3-progress-track--determinate': determinate }]"
        role="progressbar"
        :aria-label="barLabel"
        :aria-valuemin="0"
        :aria-valuemax="effectiveMax"
        :aria-valuenow="determinate ? progressValue : undefined"
        :aria-valuetext="determinate ? undefined : loadingText"
      >
        <i class="j3-progress-fill" :style="fillStyle" />
      </div>
      <small class="j3-progress-readout">{{ readout }}</small>
    </div>

    <template v-for="(item, index) in itemList" :key="itemKey(item, index)">
      <slot name="item" :item="item" :index="index">
        <div class="j3-progress-item">
          <J3Status :state="progressItemState(item.state)" />
          <div class="j3-progress-item-content">
            <strong>{{ item.label }}</strong>
            <small>{{ item.state }}</small>
          </div>
          <div v-if="item.state === 'failed'" class="j3-progress-item-actions">
            <J3Button @click="emit('retry', item)">Retry</J3Button>
          </div>
        </div>
      </slot>
    </template>
  </div>
</template>
