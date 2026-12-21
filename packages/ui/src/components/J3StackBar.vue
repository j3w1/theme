<script lang="ts">
import { computed, defineComponent, h, type PropType, type SlotsType, type VNodeChild } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Skeleton from "./J3Skeleton.vue";
import { itemLabel, paintSeries, resolveStackBarScale } from "../primitives/charts";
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

      const { entries, validMax, hasPositive, scale, scaledDenom } = resolveStackBarScale(props.items, props.max);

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

      const legendSelectable = props.selectable !== undefined ? selectable.value : undefined;

      const summaryParts: string[] = [];
      const segments: VNodeChild[] = [];
      const legendItems: VNodeChild[] = [];

      for (let i = 0; i < entries.length; i++) {
        const { item, index, numeric: displayVal, positive: pos } = entries[i]!;
        const color = paintSeries(item, index);
        const pct = pos > 0 && scaledDenom > 0 ? (100 * (pos / scale)) / scaledDenom : 0;
        const textLabel = itemLabel(item);
        const formatted = numberText(displayVal);
        const seriesIdx = index % 6;

        summaryParts.push(`${textLabel} ${formatted}`);

        segments.push(
          h("i", {
            key: index,
            class: "j3-stack-bar-seg",
            "data-series": seriesIdx,
            "data-zero": pos <= 0 ? "true" : undefined,
            style: {
              "--_j3-seg-fill": color,
              width: formatPercent(pct),
            },
          }),
        );

        legendItems.push(
          (slots.legend?.({ item, index }) as VNodeChild) ??
            h(
              J3Button,
              {
                key: index,
                variant: "tertiary",
                class: "j3-stack-bar-legend-btn",
                selectable: legendSelectable,
                onClick: () => emit("select", item),
              },
              {
                default: () => [
                  h("i", {
                    class: "j3-stack-bar-dot",
                    "data-series": seriesIdx,
                    style: { "--_j3-seg-fill": color },
                    "aria-hidden": "true",
                  }),
                  h("span", { class: "j3-stack-bar-legend-text" }, `${textLabel} ${formatted}`),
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
