<script setup lang="ts">
import { computed, provide, useAttrs } from "vue";
import J3Chart from "./J3Chart.vue";
import { resolveChartColor, SPARKLINE_HOST_KEY } from "../primitives/charts";
import type {
  J3ChartItem,
  J3ChartSeries,
  J3SparklineEvents,
  J3SparklineProps,
  J3SparklineSlots,
} from "../metadata/charts";

defineOptions({ name: "J3Sparkline", inheritAttrs: false });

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
  full: false,
  color: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});
const emit = defineEmits<J3SparklineEvents>();
defineSlots<J3SparklineSlots>();

provide(SPARKLINE_HOST_KEY, true);
const attrs = useAttrs();

function densifyItems(raw: readonly J3ChartItem[] | undefined): readonly J3ChartItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const len = raw.length;
  let sparse = false;
  for (let i = 0; i < len; i++) {
    if (!(i in raw)) {
      sparse = true;
      break;
    }
  }
  if (!sparse) return raw;
  const dense = new Array<J3ChartItem>(len);
  for (let i = 0; i < len; i++) {
    dense[i] = i in raw ? raw[i]! : null;
  }
  return dense;
}

function isSafeRootAttr(key: string): boolean {
  switch (key) {
    case "id":
    case "class":
    case "style":
    case "role":
    case "title":
    case "tabindex":
    case "tabIndex":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
      return true;
    default:
      if (key.startsWith("data-")) {
        return key !== "data-j3-cmp" && key !== "data-j3-selectable";
      }
      if (key.startsWith("aria-")) return true;
      return /^on[A-Z]/.test(key) && key !== "onSelect" && key !== "onRetry" && !key.includes(":");
  }
}

const normalizedItems = computed<readonly J3ChartItem[] | undefined>(() => densifyItems(props.items));
const isRenderedChart = computed(
  () => !props.loading && !props.error && Boolean(normalizedItems.value?.length),
);
const resolvedSeries = computed<readonly J3ChartSeries[] | undefined>(() =>
  props.color && resolveChartColor(props.color) ? [{ color: props.color }] : undefined,
);

// Read attrs via a plain render-time helper (never cached in computed) so dynamically added
// attributes and listeners forward reliably while stripping internal J3Chart prop keys.
function getRootAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (isSafeRootAttr(k)) {
      out[k] = v;
    }
  }
  if (isRenderedChart.value) {
    const base = props.full ? ["j3-sparkline", "j3-sparkline--full"] : ["j3-sparkline"];
    out.class = out.class ? [...base, out.class] : base;
    out["data-j3-cmp"] = "J3Sparkline";
  }
  return out;
}
</script>

<template>
  <J3Chart
    v-bind="getRootAttrs()"
    :items="normalizedItems"
    :label="props.label"
    :type="props.type === 'bar' ? 'bar' : props.type === 'area' ? 'area' : 'sparkline'"
    :series="resolvedSeries"
    :loading="props.loading"
    :error="props.error"
    compact
    :selectable="props.selectable"
    @select="(item, index, seriesIndex) => emit('select', item, index, seriesIndex)"
    @retry="emit('retry')"
  />
</template>
