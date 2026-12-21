<script lang="ts">
import { computed, defineComponent, h, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { finiteValue } from "../primitives/charts";
import J3Chart from "./J3Chart.vue";
import J3Gauge from "./J3Gauge.vue";
import type { J3ChartItem } from "../metadata/charts";

export type { J3LatencyProps } from "../metadata/status-charts";

export default /* @__PURE__ */ defineComponent({
  name: "J3Latency",
  props: {
    value: { type: Number as PropType<number | null | undefined>, default: undefined },
    label: { type: String, default: undefined },
    max: { type: Number, default: 500 },
    items: { type: Array as PropType<readonly J3ChartItem[]>, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  setup(props) {
    const selectable = useSelectable("content", () => props.selectable);
    const selectableAttr = computed(() => String(selectable.value));

    return () => {
      const rawItems = Array.isArray(props.items) ? props.items : [];
      const samples: J3ChartItem[] = Array.from({ length: rawItems.length }, (_, i) =>
        i in rawItems && rawItems[i] !== undefined ? rawItems[i]! : null,
      );
      const hasFiniteSample = samples.some((item) => finiteValue(item) !== null);
      const sampleLabel = samples.length === 7 ? "Last 7 samples" : `Last ${samples.length} samples`;

      return h(
        "div",
        {
          class: "j3-latency",
          "data-j3-cmp": "J3Latency",
          "data-j3-selectable": selectableAttr.value,
        },
        [
          h(J3Gauge, {
            value: props.value,
            label: props.label || "Latency",
            max: props.max,
            unit: " ms",
            selectable: selectable.value,
          }),
          hasFiniteSample
            ? h(J3Chart, {
                type: "sparkline",
                compact: true,
                items: samples,
                label: sampleLabel,
                unit: " ms",
                selectable: selectable.value,
              })
            : null,
        ],
      );
    };
  },
});
</script>
