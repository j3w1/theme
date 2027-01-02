<script lang="ts">
import { defineComponent, h, type PropType } from "vue";
import type { J3Selectable } from "../config";
import { PLOT_SERIES_PALETTE } from "../metadata/charts";
import type { J3FunnelItem } from "../metadata/operations-charts";
import { bounded, finiteNumber } from "../primitives/charts";
import { numberText } from "../primitives/money";
import { useOperationsPlot } from "../primitives/operations-plot";

export type {
  J3FunnelEvents,
  J3FunnelItem,
  J3FunnelProps,
  J3FunnelSlots,
} from "../metadata/operations-charts";

interface NormalizedFunnelEntry {
  readonly item: J3FunnelItem;
  readonly originalIndex: number;
  readonly label: string;
  readonly value: number | null;
  readonly count: number;
  readonly pctText: string;
  readonly widthPct: number;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3Funnel",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3FunnelItem[]>, default: undefined },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3FunnelItem, _index: number) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const plot = useOperationsPlot({
      componentName: "J3Funnel",
      defaultTitle: "Order pipeline",
      props,
      attrs,
      onRetry: () => emit("retry"),
    });

    return () => {
      const raw = Array.isArray(props.items) ? props.items : [];
      const compact: { item: J3FunnelItem; originalIndex: number }[] = [];
      for (let i = 0; i < raw.length; i++) {
        if (i in raw && raw[i] != null && typeof raw[i] === "object") {
          compact.push({ item: raw[i]!, originalIndex: i });
        }
      }

      const rawFirst = compact.length > 0 ? finiteNumber(compact[0]!.item.value) : null;
      const first = rawFirst !== null && rawFirst > 0 ? Math.max(1, rawFirst) : 1;

      const entries: NormalizedFunnelEntry[] = new Array(compact.length);
      const rows: (string | number | null)[][] = new Array(compact.length);
      for (let i = 0; i < compact.length; i++) {
        const { item, originalIndex } = compact[i]!;
        const label = typeof item.label === "string" && item.label ? item.label : String(originalIndex + 1);
        const value = finiteNumber(item.value);
        const count = value ?? 0;
        const share = value !== null && first > 0 ? (count / first) * 100 : null;
        const pctText = share !== null && Number.isFinite(share) ? `${numberText(share, 1)}%` : "—";
        const widthPct = share !== null && Number.isFinite(share) ? bounded(share, 100, 0) : 0;
        entries[i] = { item, originalIndex, label, value, count, pctText, widthPct };
        rows[i] = [label, value ?? "—", pctText];
      }

      return plot.renderDiagram({
        rootClass: "j3-funnel-plot",
        columns: ["Stage", "Orders", "Share"],
        rows,
        choose: (i) => {
          const entry = entries[i];
          if (entry) emit("select", entry.item, entry.originalIndex);
        },
        body: (hot) =>
          h(
            "div",
            { class: "j3-funnel" },
            entries.map((entry, i) =>
              h(
                "div",
                {
                  key: `${entry.originalIndex}-${entry.label}`,
                  "data-plot-index": i,
                  class: ["j3-funnel-step", { "j3-plot-hot": hot === i }],
                  onPointermove: (e: PointerEvent) => {
                    e.stopPropagation();
                    plot.active.value = i;
                  },
                },
                [
                  h("span", { class: "j3-funnel-label" }, entry.label),
                  h(
                    "span",
                    { class: "j3-funnel-track", "aria-hidden": "true" },
                    h("i", {
                      class: "j3-funnel-bar",
                      style: {
                        width: `${entry.widthPct}%`,
                        backgroundColor: i === hot ? PLOT_SERIES_PALETTE[0] : "var(--color-v5-accent)",
                      },
                    }),
                  ),
                  h("strong", { class: "j3-funnel-count" }, entry.value !== null ? numberText(entry.value) : "—"),
                  h("small", { class: "j3-funnel-pct" }, entry.pctText),
                ],
              ),
            ),
          ),
      });
    };
  },
});
</script>
