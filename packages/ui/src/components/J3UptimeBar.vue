<script lang="ts">
import { defineComponent, h, type PropType } from "vue";
import type { J3Selectable } from "../config";
import { PLOT_SERIES_PALETTE } from "../metadata/charts";
import type { J3UptimeBarItem, J3UptimeBarState } from "../metadata/operations-charts";
import { finiteNumber } from "../primitives/charts";
import { numberText } from "../primitives/money";
import { useOperationsPlot, type OperationsPlotLegendItem } from "../primitives/operations-plot";

export type {
  J3UptimeBarEvents,
  J3UptimeBarItem,
  J3UptimeBarProps,
  J3UptimeBarSlots,
  J3UptimeBarState,
} from "../metadata/operations-charts";

const STATE_ORDER: readonly J3UptimeBarState[] = ["up", "degraded", "down", "unknown"];

function normalizeState(raw: unknown): J3UptimeBarState {
  if (raw === "up" || raw === "degraded" || raw === "down" || raw === "unknown") return raw;
  return "unknown";
}

interface NormalizedUptimeEntry {
  readonly item: J3UptimeBarItem;
  readonly originalIndex: number;
  readonly label: string;
  readonly state: J3UptimeBarState;
  readonly value: number | string;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3UptimeBar",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3UptimeBarItem[]>, default: undefined },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3UptimeBarItem, _index: number) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const STATE_COLORS: Readonly<Record<J3UptimeBarState, string>> = {
      up: PLOT_SERIES_PALETTE[0],
      degraded: PLOT_SERIES_PALETTE[2],
      down: PLOT_SERIES_PALETTE[1],
      unknown: "var(--color-v5-line)",
    };
    const plot = useOperationsPlot({
      componentName: "J3UptimeBar",
      defaultTitle: "Service history",
      props,
      attrs,
      onRetry: () => emit("retry"),
    });

    return () => {
      const raw = Array.isArray(props.items) ? props.items : [];
      const entries: NormalizedUptimeEntry[] = [];
      const rows: (string | number | null)[][] = [];
      const seenStates: Record<J3UptimeBarState, boolean> = {
        up: false,
        degraded: false,
        down: false,
        unknown: false,
      };
      let upCount = 0;

      for (let i = 0; i < raw.length; i++) {
        if (!(i in raw) || raw[i] == null || typeof raw[i] !== "object") continue;
        const item = raw[i]!;
        const label = typeof item.label === "string" && item.label ? item.label : String(i + 1);
        const state = normalizeState(item.state);
        seenStates[state] = true;
        if (state === "up") upCount += 1;

        let displayVal: number | string = "—";
        if (typeof item.value === "number") {
          displayVal = Number.isFinite(item.value) ? item.value : "—";
        } else if (typeof item.value === "string") {
          const parsed = finiteNumber(item.value);
          displayVal = parsed !== null ? parsed : item.value || "—";
        }

        entries.push({ item, originalIndex: i, label, state, value: displayVal });
        rows.push([label, state, displayVal]);
      }

      const ratio = entries.length > 0 ? `${numberText((100 * upCount) / entries.length, 1)}%` : "0%";
      const legend: OperationsPlotLegendItem[] = [];
      for (let s = 0; s < STATE_ORDER.length; s++) {
        const key = STATE_ORDER[s]!;
        if (seenStates[key]) {
          legend.push({ label: key, color: STATE_COLORS[key] });
        }
      }

      return plot.renderDiagram({
        rootClass: "j3-uptime-bar-plot",
        marksOnly: true,
        columns: ["Check", "Status", "Latency (ms)"],
        rows,
        legend,
        choose: (i) => {
          const entry = entries[i];
          if (entry) emit("select", entry.item, entry.originalIndex);
        },
        body: (hot) =>
          h("div", { class: "j3-uptime-bar" }, [
            h(
              "div",
              { class: "j3-uptime-bar-history" },
              entries.map((entry, i) =>
                h("i", {
                  key: `${entry.originalIndex}-${entry.label}`,
                  "data-plot-index": i,
                  "data-state": entry.state,
                  class: ["j3-uptime-bar-cell", { "j3-plot-hot": i === hot }],
                  style: { backgroundColor: STATE_COLORS[entry.state] },
                }),
              ),
            ),
            h("div", { class: ["j3-plot-ends", "j3-uptime-bar-ends"] }, [
              h("small", entries[0]?.label ?? ""),
              h("strong", `${ratio} healthy`),
              h("small", entries[entries.length - 1]?.label ?? ""),
            ]),
          ]),
      });
    };
  },
});
</script>
