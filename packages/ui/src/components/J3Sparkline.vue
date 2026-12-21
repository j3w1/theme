<script setup lang="ts">
import { computed } from "vue";
import J3Chart from "./J3Chart.vue";
import { resolveChartColor } from "../primitives/charts";
import type {
  J3ChartSeries,
  J3SparklineEvents,
  J3SparklineProps,
  J3SparklineSlots,
} from "../metadata/charts";

export type {
  J3SparklineEvents,
  J3SparklineProps,
  J3SparklineSlots,
  J3SparklineType,
} from "../metadata/charts";

const props = withDefaults(defineProps<J3SparklineProps>(), {
  items: undefined,
  label: undefined,
  type: "line",
  color: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});
const emit = defineEmits<J3SparklineEvents>();
defineSlots<J3SparklineSlots>();

const isRenderedChart = computed(
  () => !props.loading && !props.error && Boolean(props.items?.length),
);
const resolvedSeries = computed<readonly J3ChartSeries[] | undefined>(() =>
  props.color && resolveChartColor(props.color) ? [{ color: props.color }] : undefined,
);
</script>

<template>
  <J3Chart
    v-bind="isRenderedChart ? { class: 'j3-sparkline', 'data-j3-cmp': 'J3Sparkline' } : {}"
    :items="props.items"
    :label="props.label"
    :type="props.type === 'bar' ? 'bar' : 'sparkline'"
    :series="resolvedSeries"
    :loading="props.loading"
    :error="props.error"
    compact
    :selectable="props.selectable"
    @select="(item, index, seriesIndex) => emit('select', item, index, seriesIndex)"
    @retry="emit('retry')"
  />
</template>
