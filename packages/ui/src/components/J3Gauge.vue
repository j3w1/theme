<script lang="ts">
import { computed, defineComponent, h, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { bounded, domainRatio, finiteNumber, withUnit } from "../primitives/charts";
import type { J3GaugeItem } from "../metadata/status-charts";

export type { J3GaugeItem, J3GaugeProps } from "../metadata/status-charts";

interface ResolvedRow {
  readonly label: string;
  readonly caption?: string;
  readonly max: number;
  readonly ariaMax: number;
  readonly ariaNow: number;
  readonly pct: number;
  readonly markPct: number | null;
  readonly markerLabel?: string;
  readonly hasMarkerCap: boolean;
  readonly capPos: number;
  readonly capAlign: "start" | "center" | "end";
  readonly isFull: boolean;
  readonly isAhead: boolean;
  readonly state: "empty" | "danger" | "ahead" | "at-pace" | "under-pace";
  readonly displayVal: string;
  readonly ariaText: string;
  readonly paceWarning?: string;
}

function resolveRow(row: J3GaugeItem): ResolvedRow {
  const rawMax = finiteNumber(row.max);
  const safeMax = rawMax !== null && rawMax > 0 ? rawMax : 100;
  const val = finiteNumber(row.value);
  const clampedVal = val === null ? null : bounded(val, safeMax, 0);
  const pct =
    clampedVal === null
      ? 0
      : clampedVal >= safeMax
        ? 100
        : bounded(domainRatio(clampedVal, 0, safeMax) * 100, 100, 0);

  const rawMark = row.marker !== undefined ? row.marker : row.forecast;
  const markVal = finiteNumber(rawMark);
  const clampedMark = markVal === null ? null : bounded(markVal, safeMax, 0);
  const markPct =
    clampedMark === null
      ? null
      : clampedMark >= safeMax
        ? 100
        : bounded(domainRatio(clampedMark, 0, safeMax) * 100, 100, 0);

  const isFull = clampedVal !== null && (clampedVal >= safeMax || pct >= 100);
  const isAhead = clampedVal !== null && markPct !== null && pct > markPct && !isFull;
  const isAtPace = clampedVal !== null && markPct !== null && pct === markPct && !isFull;

  const unit = row.unit ?? "%";
  const displayVal = row.valueText || (val === null ? "No data" : withUnit(val, unit));
  const label = row.label || "Usage";
  const ariaText =
    row.ariaValuetext ||
    (val === null
      ? "No data"
      : markPct !== null
        ? `${displayVal} used, expected ${Math.round(markPct)}%${row.markerLabel ? ` (${row.markerLabel})` : ""}`
        : `${displayVal} of ${withUnit(safeMax, unit)}`);

  const capPos = markPct !== null ? bounded(markPct, 88, 12) : 50;
  const capAlign: "start" | "center" | "end" =
    markPct !== null ? (markPct < 16 ? "start" : markPct > 84 ? "end" : "center") : "center";

  const hasMarkerCap = markPct !== null && Boolean(row.markerLabel);
  const state: ResolvedRow["state"] =
    val === null ? "empty" : isFull ? "danger" : isAhead ? "ahead" : isAtPace ? "at-pace" : "under-pace";

  const ariaMax = safeMax;
  const ariaNow = clampedVal ?? 0;

  return {
    label,
    caption: row.caption,
    max: safeMax,
    ariaMax,
    ariaNow,
    pct,
    markPct,
    markerLabel: row.markerLabel,
    hasMarkerCap,
    capPos,
    capAlign,
    isFull,
    isAhead,
    state,
    displayVal,
    ariaText,
    paceWarning: row.paceWarning,
  };
}

export default /* @__PURE__ */ defineComponent({
  name: "J3Gauge",
  props: {
    value: { type: Number as PropType<number | null | undefined>, default: undefined },
    max: { type: Number, default: 100 },
    label: { type: String, default: undefined },
    caption: { type: String, default: undefined },
    unit: { type: String, default: "%" },
    valueText: { type: String, default: undefined },
    forecast: { type: Number, default: undefined },
    marker: { type: Number, default: undefined },
    markerLabel: { type: String, default: undefined },
    paceWarning: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3GaugeItem[]>, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  setup(props) {
    const selectable = useSelectable("content", () => props.selectable);
    const selectableAttr = computed(() => String(selectable.value));

    return () => {
      const validItems: J3GaugeItem[] = [];
      if (Array.isArray(props.items)) {
        for (let i = 0; i < props.items.length; i++) {
          if (i in props.items && props.items[i] != null) {
            validItems.push(props.items[i]!);
          }
        }
      }

      const sourceRows: readonly J3GaugeItem[] =
        validItems.length > 0
          ? validItems
          : [
              {
                label: props.label,
                caption: props.caption,
                value: props.value,
                max: props.max,
                unit: props.unit,
                valueText: props.valueText,
                marker: props.marker !== undefined ? props.marker : props.forecast,
                markerLabel: props.markerLabel,
                paceWarning: props.paceWarning,
              },
            ];

      const resolved: ResolvedRow[] = new Array(sourceRows.length);
      let rowWarnText: string | undefined;
      let anyAhead = false;

      for (let i = 0; i < sourceRows.length; i++) {
        const r = resolveRow(sourceRows[i]!);
        resolved[i] = r;
        if (!rowWarnText && r.paceWarning) {
          rowWarnText = r.paceWarning;
        }
        if (r.isAhead) {
          anyAhead = true;
        }
      }

      const warnText = props.paceWarning || rowWarnText;
      const showPace = Boolean(warnText || anyAhead);

      return h(
        "div",
        {
          class: ["j3-gauge", { "j3-gauge--stacked": resolved.length > 1 }],
          "data-j3-cmp": "J3Gauge",
          "data-j3-selectable": selectableAttr.value,
        },
        [
          h(
            "div",
            {
              class: ["j3-gauge-pace", { "j3-gauge-pace--empty": !showPace }],
              role: "status",
            },
            showPace
              ? [
                  h("span", { class: "j3-gauge-pace-glyph", "aria-hidden": "true" }, "⚠"),
                  h("span", warnText || "Ahead of expected pace"),
                ]
              : [],
          ),
          h(
            "div",
            { class: "j3-gauge-rows" },
            resolved.map((row, idx) => {
              const capMaxWidth =
                row.capAlign === "start"
                  ? `${100 - row.capPos}%`
                  : row.capAlign === "end"
                    ? `${row.capPos}%`
                    : `${Math.min(row.capPos, 100 - row.capPos) * 2}%`;
              return h(
                "div",
                {
                  key: idx,
                  class: [
                    "j3-gauge-row",
                    {
                      "j3-gauge-row--danger": row.isFull,
                      "j3-gauge-row--ahead": row.isAhead,
                      "j3-gauge-row--has-marker-cap": row.hasMarkerCap,
                    },
                  ],
                  "data-gauge-state": row.state,
                },
                [
                  h("div", { class: "j3-gauge-info" }, [
                    h("span", { class: "j3-gauge-label" }, row.label),
                    row.caption ? h("small", { class: "j3-gauge-cap" }, row.caption) : null,
                  ]),
                  h(
                    "div",
                    {
                      class: "j3-gauge-bar-col",
                      style: row.hasMarkerCap ? { "--_j3-cap-max": capMaxWidth } : undefined,
                    },
                    [
                      h(
                        "div",
                        {
                          class: "j3-gauge-track",
                          role: "meter",
                          "aria-valuemin": 0,
                          "aria-valuemax": row.ariaMax,
                          "aria-valuenow": row.ariaNow,
                          "aria-label": row.label,
                          "aria-valuetext": row.ariaText,
                        },
                        [
                          h("i", {
                            class: "j3-gauge-fill",
                            style: { width: `${row.pct}%` },
                          }),
                          row.markPct !== null
                            ? h("b", {
                                class: "j3-gauge-marker",
                                style: { insetInlineStart: `${row.markPct}%` },
                                "aria-hidden": "true",
                              })
                            : null,
                        ],
                      ),
                      row.hasMarkerCap
                        ? h(
                            "small",
                            {
                              class: ["j3-gauge-mark-cap", `j3-gauge-mark-cap--${row.capAlign}`],
                              style: { "--_j3-mark-pos": String(row.capPos) },
                            },
                            row.markerLabel,
                          )
                        : null,
                    ],
                  ),
                  h(
                    "strong",
                    {
                      class: ["j3-gauge-val", { "j3-gauge-val--danger": row.isFull }],
                    },
                    [
                      row.isFull ? h("span", { class: "j3-gauge-x", "aria-hidden": "true" }, "✕ ") : null,
                      row.displayVal,
                    ],
                  ),
                  // Keeps the marker text's space free under a wide row (A309); CSS draws the hidden copy that sizes it.
                  row.hasMarkerCap
                    ? h("span", {
                        class: "j3-gauge-mark-room",
                        style: { "--_j3-cap-max": capMaxWidth },
                        "data-text": row.markerLabel,
                        "aria-hidden": "true",
                      })
                    : null,
                ],
              );
            }),
          ),
        ],
      );
    };
  },
});
</script>
