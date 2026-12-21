<script lang="ts">
import { computed, defineComponent, h, type PropType, type SlotsType, type VNodeChild } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Skeleton from "./J3Skeleton.vue";
import { finiteNumber, finiteValue, itemLabel, paintSeries } from "../primitives/charts";
import { numberText } from "../primitives/money";
import type {
  J3StackBarItem,
  J3StackBarSlots,
} from "../metadata/status-charts";

export type {
  J3StackBarEvents,
  J3StackBarItem,
  J3StackBarItemObject,
  J3StackBarLegendSlotProps,
  J3StackBarProps,
  J3StackBarSlots,
} from "../metadata/status-charts";

function formatPercent(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return "0%";
  const clamped = Math.min(100, pct);
  const rounded = Math.round(clamped * 10000) / 10000;
  return `${rounded}%`;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3StackBar",
  props: {
    items: { type: Array as PropType<readonly J3StackBarItem[]>, default: undefined },
    label: { type: String, default: undefined },
    max: { type: Number, default: undefined },
    empty: { type: String, default: undefined },
    loading: { type: Boolean, default: false },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3StackBarItem) => true,
  },
  slots: Object as SlotsType<J3StackBarSlots>,
  setup(props, { emit, slots }) {
    const selectable = useSelectable("content", () => props.selectable);
    const selectableAttr = computed(() => String(selectable.value));

    return () => {
      if (props.loading) {
        return h(
          "div",
          {
            class: ["j3-stack-bar", "j3-stack-bar--loading"],
            "data-j3-cmp": "J3StackBar",
            "data-j3-selectable": selectableAttr.value,
          },
          [
            props.label ? h("span", { class: "j3-stack-bar-title" }, props.label) : null,
            h(J3Skeleton, {
              lines: 1,
              label: `${props.label || "Allocation"} loading`,
              selectable: selectable.value,
            }),
          ],
        );
      }

      const list = Array.isArray(props.items) ? props.items : [];
      const rawMax = finiteNumber(props.max);
      const validMax = rawMax !== null && rawMax > 0 ? rawMax : null;

      // Overflow-safe scaling across arbitrary finite numbers (including Number.MAX_VALUE and large arrays).
      let maxPositive = validMax ?? 0;
      let hasPositive = false;
      const numericValues: number[] = new Array(list.length);
      const positiveValues: number[] = new Array(list.length);

      for (let i = 0; i < list.length; i++) {
        const v = finiteValue(list[i]);
        numericValues[i] = v ?? 0;
        const pos = v !== null && v > 0 ? v : 0;
        positiveValues[i] = pos;
        if (pos > 0) {
          hasPositive = true;
          if (pos > maxPositive) maxPositive = pos;
        }
      }

      if (!hasPositive && validMax === null) {
        const emptyText = props.empty || "No allocation yet";
        const ariaLabel = `${props.label ? `${props.label}: ` : ""}0, ${emptyText}`;
        return h(
          "div",
          {
            class: ["j3-stack-bar", "j3-stack-bar--empty"],
            "data-j3-cmp": "J3StackBar",
            "data-j3-selectable": selectableAttr.value,
          },
          [
            h("div", { class: "j3-stack-bar-head" }, [
              props.label ? h("span", { class: "j3-stack-bar-lbl" }, props.label) : null,
              h("span", { class: "j3-stack-bar-zero" }, "0"),
            ]),
            h("div", {
              class: ["j3-stack-bar-track", "j3-stack-bar-track--empty"],
              role: "img",
              "aria-label": ariaLabel,
            }),
            h("small", { class: "j3-stack-bar-cap" }, emptyText),
          ],
        );
      }

      const scale = maxPositive > 0 ? maxPositive : 1;
      let scaledSum = 0;
      for (let i = 0; i < positiveValues.length; i++) {
        scaledSum += positiveValues[i]! / scale;
      }
      const scaledDenom = validMax !== null ? validMax / scale : scaledSum > 0 ? scaledSum : 1;

      const summaryParts: string[] = [];
      const segments: VNodeChild[] = [];
      const legendItems: VNodeChild[] = [];

      for (let i = 0; i < list.length; i++) {
        const item = list[i]!;
        const color = paintSeries(item, i);
        const pos = positiveValues[i]!;
        const displayVal = numericValues[i]!;
        const pct = pos > 0 && scaledDenom > 0 ? (100 * (pos / scale)) / scaledDenom : 0;
        const textLabel = itemLabel(item);
        const formatted = numberText(displayVal);
        const seriesIdx = i % 6;

        summaryParts.push(`${textLabel} ${formatted}`);

        segments.push(
          h("i", {
            key: i,
            class: "j3-stack-bar-seg",
            "data-series": seriesIdx,
            "data-zero": pos <= 0 ? "true" : undefined,
            style: {
              backgroundColor: color,
              width: formatPercent(pct),
            },
          }),
        );

        legendItems.push(
          (slots.legend?.({ item, index: i }) as VNodeChild) ??
            h(
              J3Button,
              {
                key: i,
                variant: "tertiary",
                class: "j3-stack-bar-legend-btn",
                onClick: () => emit("select", item),
              },
              {
                default: () => [
                  h("i", {
                    class: "j3-stack-bar-dot",
                    "data-series": seriesIdx,
                    style: { backgroundColor: color },
                    "aria-hidden": "true",
                  }),
                  `${textLabel} ${formatted}`,
                ],
              },
            ),
        );
      }

      const barAriaLabel =
        summaryParts.length > 0
          ? `${props.label ? `${props.label}: ` : ""}${summaryParts.join(", ")}`
          : props.label || "Allocation";

      return h(
        "div",
        {
          class: "j3-stack-bar",
          "data-j3-cmp": "J3StackBar",
          "data-j3-selectable": selectableAttr.value,
        },
        [
          props.label ? h("span", { class: "j3-stack-bar-title" }, props.label) : null,
          h(
            "div",
            {
              class: "j3-stack-bar-track",
              role: "img",
              "aria-label": barAriaLabel,
            },
            segments,
          ),
          h("div", { class: ["j3-cluster", "j3-stack-bar-legend"] }, legendItems),
        ],
      );
    };
  },
});
</script>
