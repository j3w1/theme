<script lang="ts">
import { defineComponent, h, type PropType, type VNode } from "vue";
import type { J3Selectable } from "../config";
import { PLOT_SERIES_PALETTE } from "../metadata/charts";
import type { J3HeatmapItem, J3HeatmapItemObject } from "../metadata/operations-charts";
import { finiteNumber } from "../primitives/charts";
import { numberText } from "../primitives/money";
import { useOperationsPlot } from "../primitives/operations-plot";

export type {
  J3HeatmapEvents,
  J3HeatmapItem,
  J3HeatmapItemObject,
  J3HeatmapProps,
  J3HeatmapSlots,
} from "../metadata/operations-charts";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const AXIS_STOPS = [0, 6, 12, 18, 23] as const;

interface NormalizedHeatmapEntry {
  readonly item: J3HeatmapItem;
  readonly originalIndex: number;
  readonly label: string;
  readonly value: number | null;
  readonly dayText: string;
}

function isHeatmapObject(item: J3HeatmapItem): item is J3HeatmapItemObject {
  return typeof item === "object" && item !== null;
}

function calendarSlot(day: number) {
  return {
    gridColumnStart: String(day % 7 + 1),
    gridRowStart: String(Math.floor(day / 7) + 2),
  };
}

export default /* @__PURE__ */ defineComponent({
  name: "J3Heatmap",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3HeatmapItem[]>, default: undefined },
    columns: { type: Number, default: 24 },
    rowNames: { type: Array as PropType<readonly string[]>, default: undefined },
    offset: { type: Number, default: undefined },
    calendar: { type: Boolean, default: false },
    masked: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3HeatmapItem, _index: number) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const plot = useOperationsPlot({
      componentName: "J3Heatmap",
      defaultTitle: "Activity",
      props,
      attrs,
      onRetry: () => emit("retry"),
    });

    return () => {
      const raw = Array.isArray(props.items) ? props.items : [];
      const entries: NormalizedHeatmapEntry[] = [];
      let peak = 1;

      for (let i = 0; i < raw.length; i++) {
        if (!(i in raw) || raw[i] === undefined) continue;
        const item = raw[i]!;
        const obj = isHeatmapObject(item) ? item : null;
        const label = obj && typeof obj.label === "string" && obj.label ? obj.label : String(i + 1);
        const value = obj ? finiteNumber(obj.value) : finiteNumber(item);
        if (value !== null) {
          const abs = Math.abs(value);
          if (abs > peak) peak = abs;
        }
        const dayText =
          obj && obj.day !== undefined && obj.day !== null
            ? String(obj.day)
            : String(i + 1);
        entries.push({ item, originalIndex: i, label, value, dayText });
      }

      const rawCols = finiteNumber(props.columns);
      const cols = rawCols !== null && rawCols >= 1 ? Math.min(366, Math.max(1, Math.trunc(rawCols))) : 24;
      const rawOffset = finiteNumber(props.offset);
      const safeOffset = rawOffset !== null && rawOffset > 0 ? Math.min(6, Math.trunc(rawOffset)) : 0;
      const rowNames = Array.isArray(props.rowNames) ? props.rowNames : [];

      const rows: (string | number | null)[][] = entries.map((entry) => [
        entry.label,
        props.masked ? "••••" : (entry.value ?? "—"),
      ]);

      return plot.renderDiagram({
        rootClass: "j3-heatmap",
        marksOnly: true,
        columns: [props.calendar ? "Date" : "Interval", "Value"],
        rows,
        choose: (i) => {
          const entry = entries[i];
          if (entry) emit("select", entry.item, entry.originalIndex);
        },
        body: (hot) => {
          const renderCell = (i: number): VNode => {
            const entry = entries[i]!;
            const n = entry.value ?? 0;
            const ink = props.calendar
              ? n < 0
                ? PLOT_SERIES_PALETTE[1]
                : PLOT_SERIES_PALETTE[0]
              : "var(--color-v5-accent)";
            const ratio = peak > 0 ? Math.abs(n) / peak : 0;
            const level = Math.round((props.calendar ? 34 : 90) * ratio) + 8;
            const intensity = n ? String(Math.min(4, Math.max(1, Math.ceil(ratio * 4)))) : "0";
            return h(
              "div",
              {
                key: `${entry.originalIndex}-${entry.label}`,
                "data-plot-index": i,
                "data-intensity": intensity,
                "data-sign": props.calendar && n !== 0 ? (n < 0 ? "neg" : "pos") : undefined,
                "data-contrast": props.calendar && n > 0 ? (level > 38 ? "high" : level > 32 ? "bright" : undefined) : undefined,
                class: ["j3-heatmap-cell", { "j3-plot-hot": i === hot }],
                style: {
                  ...(props.calendar && calendarSlot(safeOffset + entry.originalIndex)),
                  background: n
                    ? `color-mix(in srgb, ${ink} ${level}%, var(--color-v5-canvas))`
                    : "var(--color-v5-track)",
                },
                onPointermove: (e: PointerEvent) => {
                  e.stopPropagation();
                  plot.active.value = i;
                },
              },
              props.calendar
                ? [
                    h("span", entry.dayText),
                    n && !props.masked
                      ? h("small", { style: { color: ink } }, `${n > 0 ? "+" : ""}${numberText(n)}`)
                      : null,
                  ]
                : undefined,
            );
          };

          if (props.calendar) {
            const calendarNodes: VNode[] = [];
            for (let d = 0; d < WEEKDAYS.length; d++) {
              calendarNodes.push(h("small", { key: `wd-${d}`, class: "j3-heatmap-weekday" }, WEEKDAYS[d]));
            }
            for (let o = 0; o < safeOffset; o++) {
              calendarNodes.push(h("span", { key: `off-${o}`, "aria-hidden": "true" }));
            }
            for (let i = 0; i < entries.length; i++) {
              calendarNodes.push(renderCell(i));
            }
            // Anchor the end of the period even when no mark reaches its final week.
            const last = raw.length - 1;
            if (raw[last] === undefined) {
              calendarNodes.push(h("span", { key: "end", "aria-hidden": "true", style: calendarSlot(safeOffset + last) }));
            }
            return h("div", { class: "j3-heatmap-calendar" }, calendarNodes);
          }

          // Geometry follows the source slots. Only observations participate in
          // the slider, tooltip and table, even when a whole interval is missing.
          const rowCount = Math.ceil(raw.length / cols);
          const byRow: number[][] = [];
          entries.forEach(({ originalIndex }, i) => {
            const row: number[] = (byRow[originalIndex % rowCount] ??= []);
            row[Math.floor(originalIndex / rowCount)] = i;
          });
          const gridRows: VNode[] = [];
          for (let r = 0; r < rowCount; r++) {
            // A long sparse interval can span thousands of empty weeks. Keep
            // each weekday line without mounting an entire grid per line.
            if (!byRow[r] && !rowNames[r]) {
              let end = r + 1;
              while (end < rowCount && !byRow[end] && !rowNames[end]) end++;
              if (end - r > WEEKDAYS.length) {
                const labels = Array.from({ length: end - r }, (_, i) => WEEKDAYS[(r + i + 1) % 7]);
                gridRows.push(h("div", { key: `row-${r}`, class: "j3-heatmap-row" }, [
                  h("small", { class: "j3-heatmap-row-label j3-heatmap-empty-days" }, [
                    h("span", labels.join("\n")),
                  ]),
                  h("div", { class: "j3-heatmap-cells" }),
                ]));
                r = end - 1;
                continue;
              }
            }
            const rowName =
              r in rowNames && typeof rowNames[r] === "string" && rowNames[r]
                ? rowNames[r]!
                : WEEKDAYS[(r + 1) % 7]!;
            const cells: VNode[] = [];
            for (let c = 0; c < cols; c++) {
              const idx = byRow[r]?.[c];
              cells.push(idx !== undefined ? renderCell(idx) : h("span", { key: `pad-${r}-${c}`, "aria-hidden": "true" }));
            }
            gridRows.push(
              h("div", { key: `row-${r}`, class: "j3-heatmap-row" }, [
                h("small", { class: "j3-heatmap-row-label" }, rowName),
                h(
                  "div",
                  {
                    class: "j3-heatmap-cells",
                    style: { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` },
                  },
                  cells,
                ),
              ]),
            );
          }

          return h("div", { class: "j3-heatmap-grid" }, [
            h(
              "div",
              { class: "j3-heatmap-axis" },
              AXIS_STOPS.map((v) =>
                h(
                  "small",
                  { key: `ax-${v}` },
                  cols === 24 ? String(v).padStart(2, "0") : String(Math.round((v * (cols - 1)) / 23) + 1),
                ),
              ),
            ),
            ...gridRows,
            h("div", { class: ["j3-plot-ends", "j3-heatmap-ends"] }, [
              h("small", "Low"),
              h("span", { class: "j3-heatmap-scale", "aria-hidden": "true" }),
              h("small", "High"),
            ]),
          ]);
        },
      });
    };
  },
});
</script>
