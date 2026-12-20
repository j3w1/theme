<script setup lang="ts">
import { computed } from "vue";
import J3Chart from "./J3Chart.vue";
import {
  sparklineDefaults,
  type J3SparklineEvents,
  type J3SparklineProps,
  type J3SparklineSlots,
} from "../metadata/charts";

export type {
  J3SparklineEvents,
  J3SparklineProps,
  J3SparklineSlots,
  J3SparklineType,
} from "../metadata/charts";

const props = withDefaults(defineProps<J3SparklineProps>(), sparklineDefaults);
const emit = defineEmits<J3SparklineEvents>();
defineSlots<J3SparklineSlots>();
const hasItems = computed(() => Boolean(props.items?.length));
</script>

<template>
  <J3Chart
    v-bind="hasItems ? { class: 'j3-sparkline', 'data-j3-cmp': 'J3Sparkline' } : {}"
    :items="props.items"
    :label="props.label"
    :type="props.type === 'bar' ? 'bar' : 'sparkline'"
    compact
    :selectable="props.selectable"
    @select="(item, index, seriesIndex) => emit('select', item, index, seriesIndex)"
  />
</template>
