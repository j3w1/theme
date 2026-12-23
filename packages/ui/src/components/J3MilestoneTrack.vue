<script lang="ts">
import { defineComponent, h, type PropType } from "vue";
import type { J3Selectable } from "../config";
import type { J3StatusState } from "../metadata/display";
import type { J3MilestoneTrackItem } from "../metadata/operations-charts";
import { finiteNumber } from "../primitives/charts";
import { numberText } from "../primitives/money";
import { useOperationsPlot } from "../primitives/operations-plot";
import J3Status from "./J3Status.vue";

export type {
  J3MilestoneTrackEvents,
  J3MilestoneTrackItem,
  J3MilestoneTrackProps,
  J3MilestoneTrackSlots,
} from "../metadata/operations-charts";

interface NormalizedMilestoneEntry {
  readonly item: J3MilestoneTrackItem;
  readonly originalIndex: number;
  readonly label: string;
  readonly planned: string;
  readonly dateText: string;
  readonly isActual: boolean;
  readonly delay: number;
  readonly delayText: string | null;
  readonly state: J3StatusState | undefined;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3MilestoneTrack",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3MilestoneTrackItem[]>, default: undefined },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3MilestoneTrackItem, _index: number) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const plot = useOperationsPlot({
      componentName: "J3MilestoneTrack",
      defaultTitle: "Shipment milestones",
      props,
      attrs,
      onRetry: () => emit("retry"),
    });

    return () => {
      const raw = Array.isArray(props.items) ? props.items : [];
      const entries: NormalizedMilestoneEntry[] = [];
      const rows: (string | number | null)[][] = [];

      for (let i = 0; i < raw.length; i++) {
        if (!(i in raw) || raw[i] == null || typeof raw[i] !== "object") continue;
        const item = raw[i]!;
        const label = typeof item.label === "string" && item.label ? item.label : String(i + 1);
        const planned = typeof item.planned === "string" && item.planned ? item.planned : "—";
        const actual = typeof item.actual === "string" && item.actual ? item.actual : "";
        const eta = typeof item.eta === "string" && item.eta ? item.eta : "";
        const dateText = actual || eta || "—";
        const delayRaw = finiteNumber(item.delay);
        const delay = delayRaw !== null ? delayRaw : 0;
        const delayText = delay
          ? `${delay > 0 ? "+" : ""}${numberText(delay)}${Math.abs(delay) === 1 ? " day" : " days"}`
          : null;
        entries.push({
          item,
          originalIndex: i,
          label,
          planned,
          dateText,
          isActual: Boolean(actual),
          delay,
          delayText,
          state: item.state,
        });
        rows.push([label, planned, dateText, delay]);
      }

      return plot.renderDiagram({
        rootClass: "j3-milestone-track",
        columns: ["Stop", "Planned", "Actual / ETA", "Delay (days)"],
        rows,
        choose: (i) => {
          const entry = entries[i];
          if (entry) emit("select", entry.item, entry.originalIndex);
        },
        body: (hot) =>
          h(
            "div",
            { class: "j3-milestone-track-list" },
            entries.map((entry, i) =>
              h(
                "div",
                {
                  key: `${entry.originalIndex}-${entry.label}`,
                  "data-plot-index": i,
                  class: ["j3-milestone-track-row", { "j3-plot-hot": hot === i }],
                  onPointermove: (e: PointerEvent) => {
                    e.stopPropagation();
                    plot.active.value = i;
                  },
                },
                [
                  h(J3Status, {
                    state: entry.state,
                    label: entry.isActual ? "Arrived" : "ETA",
                    variant: "plain",
                    selectable: plot.selectable.value,
                  }),
                  h("span", { class: "j3-milestone-track-stop" }, [
                    h("strong", entry.label),
                    h("small", `Planned ${entry.planned}`),
                  ]),
                  h("span", { class: "j3-milestone-track-dates" }, [
                    h("strong", entry.dateText),
                    entry.delayText ? h("small", { class: "j3-milestone-track-delay" }, entry.delayText) : null,
                  ]),
                ],
              ),
            ),
          ),
      });
    };
  },
});
</script>
