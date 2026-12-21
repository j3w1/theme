<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType } from "vue";
import type { J3Selectable } from "../config";
import { PLOT_SERIES_PALETTE } from "../metadata/charts";
import type { J3GanttItem } from "../metadata/operations-charts";
import { bounded, finiteNumber } from "../primitives/charts";
import { numberText } from "../primitives/money";
import { useOperationsPlot } from "../primitives/operations-plot";
import J3ScrollArea from "./J3ScrollArea.vue";

export type {
  J3GanttEvents,
  J3GanttItem,
  J3GanttProps,
  J3GanttSlots,
} from "../metadata/operations-charts";

interface NormalizedGanttEntry {
  readonly item: J3GanttItem;
  readonly originalIndex: number;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly rangeText: string;
  readonly progress: number | null;
  readonly progressText: string;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3Gantt",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3GanttItem[]>, default: undefined },
    max: { type: Number, default: undefined },
    today: { type: Number, default: undefined },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3GanttItem, _index: number) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const plot = useOperationsPlot({
      componentName: "J3Gantt",
      defaultTitle: "Schedule",
      props,
      attrs,
      onRetry: () => emit("retry"),
    });

    const isCoarse = ref(false);
    let pointerMedia: MediaQueryList | null = null;

    function syncCoarse(): void {
      isCoarse.value = Boolean(pointerMedia?.matches);
    }

    onMounted(() => {
      pointerMedia =
        typeof window !== "undefined" && typeof window.matchMedia === "function"
          ? window.matchMedia("(pointer: coarse)")
          : null;
      syncCoarse();
      pointerMedia?.addEventListener?.("change", syncCoarse);
    });

    onBeforeUnmount(() => {
      pointerMedia?.removeEventListener?.("change", syncCoarse);
    });

    return () => {
      const raw = Array.isArray(props.items) ? props.items : [];
      const entries: NormalizedGanttEntry[] = [];
      let dataMax = 1;

      for (let i = 0; i < raw.length; i++) {
        if (!(i in raw) || raw[i] == null || typeof raw[i] !== "object") continue;
        const item = raw[i]!;
        const label = typeof item.label === "string" && item.label ? item.label : String(i + 1);
        const startRaw = finiteNumber(item.start);
        const endRaw = finiteNumber(item.end);
        const rawStart = startRaw ?? 0;
        const rawEnd = endRaw ?? rawStart;
        const start = Math.min(rawStart, rawEnd);
        const end = Math.max(rawStart, rawEnd);
        if (end > dataMax) dataMax = end;
        const rangeText =
          typeof item.range === "string" && item.range
            ? item.range
            : `${numberText(start)}–${numberText(end)}`;
        const progRaw = finiteNumber(item.progress);
        const progress = progRaw !== null ? bounded(progRaw, 1, 0) : null;
        const progressText = progress === null ? "—" : `${numberText(Math.round(progress * 100))}%`;
        entries.push({ item, originalIndex: i, label, start, end, rangeText, progress, progressText });
      }

      const explicitMax = finiteNumber(props.max);
      const scaleMax = explicitMax !== null && explicitMax > 0 ? explicitMax : dataMax;
      const todayVal = finiteNumber(props.today);
      const todayPct = todayVal !== null ? bounded((100 * todayVal) / scaleMax, 100, 0) : null;
      const title = props.label || "Schedule";

      const rows: (string | number | null)[][] = entries.map((entry) => [
        entry.label,
        entry.rangeText,
        entry.progressText,
      ]);

      return plot.renderDiagram({
        rootClass: "j3-gantt",
        columns: ["Task", "Window", "Complete"],
        rows,
        choose: (i) => {
          const entry = entries[i];
          if (entry) emit("select", entry.item, entry.originalIndex);
        },
        body: (hot) => {
          const grid = h("div", { class: "j3-gantt-grid" }, [
            ...entries.map((entry, i) => {
              const rawStart = Math.min(entry.start, entry.end);
              const rawEnd = Math.max(entry.start, entry.end);
              const leftPct = bounded((100 * rawStart) / scaleMax, 100, 0);
              const rightPct = bounded((100 * rawEnd) / scaleMax, 100, leftPct);
              const widthPct = Math.max(0, rightPct - leftPct);
              const progressPct = entry.progress !== null ? bounded(entry.progress * 100, 100, 0) : 0;

              return h(
                "div",
                {
                  key: `${entry.originalIndex}-${entry.label}`,
                  "data-plot-index": i,
                  class: ["j3-gantt-task", { "j3-plot-hot": hot === i }],
                  onPointermove: (e: PointerEvent) => {
                    e.stopPropagation();
                    plot.active.value = i;
                  },
                },
                [
                  h("span", { class: "j3-gantt-label" }, entry.label),
                  h("div", { class: "j3-gantt-line", "aria-hidden": "true" }, [
                    h(
                      "i",
                      {
                        class: "j3-gantt-window",
                        style: {
                          insetInlineStart: `${leftPct}%`,
                          width: `${widthPct}%`,
                        },
                      },
                      h("i", {
                        class: "j3-gantt-progress",
                        style: { width: `${progressPct}%` },
                      }),
                    ),
                    todayPct !== null
                      ? h("b", {
                          class: "j3-gantt-today",
                          style: { insetInlineStart: `${todayPct}%` },
                        })
                      : null,
                  ]),
                  h("small", { class: "j3-gantt-range" }, entry.rangeText),
                ],
              );
            }),
            h("div", { class: ["j3-plot-key", "j3-gantt-key"] }, [
              h("span", [
                h("i", {
                  class: "j3-plot-dot",
                  style: { backgroundColor: PLOT_SERIES_PALETTE[0] },
                  "aria-hidden": "true",
                }),
                "Complete",
              ]),
              h("span", [
                h("i", {
                  class: "j3-plot-dot",
                  style: { backgroundColor: PLOT_SERIES_PALETTE[3] },
                  "aria-hidden": "true",
                }),
                "Planned",
              ]),
              todayVal !== null ? h("span", `Today · day ${todayVal}`) : null,
            ]),
          ]);

          return isCoarse.value
            ? h(
                J3ScrollArea,
                {
                  label: title,
                  horizontal: true,
                  class: "j3-gantt-scroll",
                  selectable: plot.selectable.value,
                },
                () => grid,
              )
            : grid;
        },
      });
    };
  },
});
</script>
