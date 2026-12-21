<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import J3Status from "./J3Status.vue";
import {
  timelineDayRange,
  timelineDefaults,
  timelineItemKey,
  timelineItemLabel,
  timelineItemObject,
  timelineNodeState,
  type J3TimelineItem,
  type J3TimelineProps,
  type J3TimelineSlots,
} from "../metadata/timeline";

defineOptions({ name: "J3Timeline" });

export type {
  J3TimelineItem,
  J3TimelineItemObject,
  J3TimelineNodeState,
  J3TimelineProps,
  J3TimelineSlots,
} from "../metadata/timeline";

const props = withDefaults(defineProps<J3TimelineProps>(), timelineDefaults);
const slots = defineSlots<J3TimelineSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const entries = computed(() => props.items ?? []);
const progressNodes = computed(() => Boolean(props.progress || props.stepper));
const activeIndex = computed(() => {
  if (progressNodes.value) {
    const explicitCurrent = entries.value.findIndex((item) => timelineItemObject(item)?.node === "current");
    if (explicitCurrent >= 0) return explicitCurrent;
    if (props.current === undefined) return -1;
    return entries.value.findIndex((item) => {
      const node = timelineItemObject(item)?.node;
      if (node === "done" || node === "pending") return false;
      return timelineItemKey(item) === props.current;
    });
  }
  return props.current === undefined
    ? -1
    : entries.value.findIndex((item) => timelineItemKey(item) === props.current);
});

function isCurrent(index: number): boolean {
  return activeIndex.value >= 0 && index === activeIndex.value;
}

function itemClasses(item: J3TimelineItem, index: number): string[] {
  const classes = ["j3-timeline-item"];
  if (progressNodes.value) {
    classes.push(`j3-timeline-item--${timelineNodeState(item, index, activeIndex.value)}`);
  }
  return classes;
}

function dayStyle(item: J3TimelineItem): { left: string; width: string } {
  const obj = timelineItemObject(item);
  return timelineDayRange(obj?.start, obj?.end);
}
</script>

<template>
  <ol
    :class="[
      'j3-timeline',
      {
        'j3-timeline--day': day,
        'j3-timeline--steps': stepper,
        'j3-timeline--progress-nodes': progressNodes,
      },
    ]"
    data-j3-cmp="J3Timeline"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <li
      v-for="(item, index) in entries"
      :key="`${String(timelineItemKey(item))}-${index}`"
      :class="itemClasses(item, index)"
      :aria-current="isCurrent(index) ? 'step' : undefined"
    >
      <slot v-if="slots.item" name="item" :item="item" />
      <template v-else>
        <small v-if="timelineItemObject(item)?.time" class="j3-timeline-time">{{ timelineItemObject(item)?.time }}</small>
        <span class="j3-timeline-label">{{ timelineItemLabel(item) }}</span>
        <J3Status
          v-if="timelineItemObject(item)?.state"
          :state="timelineItemObject(item)!.state"
          :label="timelineItemObject(item)?.stateLabel"
          :selectable="resolvedSelectable"
        />
        <small v-if="timelineItemObject(item)?.meta" class="j3-timeline-meta">{{ timelineItemObject(item)?.meta }}</small>
        <div v-if="day" class="j3-timeline-day-lane" aria-hidden="true">
          <i class="j3-timeline-day-bar" :style="dayStyle(item)" />
        </div>
      </template>
    </li>
  </ol>
</template>
