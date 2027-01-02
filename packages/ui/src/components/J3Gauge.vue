<script lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import { bounded, domainRatio, finiteNumber, withUnit } from "../primitives/charts";
import {
  formatGaugeCountdown,
  formatGaugeFreshness,
  parseGaugeTime,
  type J3GaugeItem,
  type J3GaugeMode,
  type J3GaugeTime,
  type J3GaugeTone,
} from "../metadata/status-charts";
import { RELATIVE_TIME_REFRESH } from "../metadata/text";
import J3Button from "./J3Button.vue";
import J3Segmented from "./J3Segmented.vue";

export type {
  J3GaugeEvents,
  J3GaugeItem,
  J3GaugeMode,
  J3GaugeProps,
  J3GaugeTime,
  J3GaugeTone,
} from "../metadata/status-charts";

const GAUGE_TONE_META: Readonly<Record<J3GaugeTone, { readonly glyph: string; readonly spoken: string }>> = {
  ok: { glyph: "✓ ", spoken: "good" },
  warn: { glyph: "⚠ ", spoken: "warning" },
  danger: { glyph: "✕ ", spoken: "danger" },
};

const GAUGE_MODE_ITEMS = [
  { value: "used", label: "Used" },
  { value: "remaining", label: "Remaining" },
] as const;

function resolveGaugeTone(tone: unknown): J3GaugeTone | undefined {
  return typeof tone === "string" && Object.hasOwn(GAUGE_TONE_META, tone)
    ? (tone as J3GaugeTone)
    : undefined;
}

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
  readonly state: "empty" | "danger" | "full" | "ahead" | "at-pace" | "under-pace";
  readonly tone?: J3GaugeTone;
  readonly effectiveTone?: J3GaugeTone;
  readonly displayVal: string;
  readonly ariaText: string;
  readonly paceWarning?: string;
}

function resolveRow(
  row: J3GaugeItem,
  fallbackTone: J3GaugeTone | undefined,
  mode: J3GaugeMode,
  nowMs: number | null,
  fallbackUnavailable: string | undefined,
): ResolvedRow {
  const rawMax = finiteNumber(row.max);
  const safeMax = rawMax !== null && rawMax > 0 ? rawMax : 100;
  const val = finiteNumber(row.value);
  const clampedVal = val === null ? null : bounded(val, safeMax, 0);
  const usedPct =
    clampedVal === null
      ? 0
      : clampedVal >= safeMax
        ? 100
        : bounded(domainRatio(clampedVal, 0, safeMax) * 100, 100, 0);

  const rawMark = row.marker !== undefined ? row.marker : row.forecast;
  const markVal = finiteNumber(rawMark);
  const clampedMark = markVal === null ? null : bounded(markVal, safeMax, 0);
  const usedMarkPct =
    clampedMark === null
      ? null
      : clampedMark >= safeMax
        ? 100
        : bounded(domainRatio(clampedMark, 0, safeMax) * 100, 100, 0);

  const remainingMode = mode === "remaining";
  const pct = clampedVal === null ? 0 : remainingMode ? Math.max(0, 100 - usedPct) : usedPct;
  const markPct = usedMarkPct === null ? null : remainingMode ? Math.max(0, 100 - usedMarkPct) : usedMarkPct;

  const isFull = clampedVal !== null && (clampedVal >= safeMax || usedPct >= 100);
  const isAhead = clampedVal !== null && usedMarkPct !== null && usedPct > usedMarkPct && !isFull;
  const isAtPace = clampedVal !== null && usedMarkPct !== null && usedPct === usedMarkPct && !isFull;

  const unit = row.unit ?? "%";
  const unavailableLabel = row.unavailable || fallbackUnavailable || "No data";
  const remainingVal = clampedVal === null ? null : Math.max(0, Number((safeMax - clampedVal).toFixed(4)));
  const displayVal =
    row.valueText ||
    (val === null
      ? unavailableLabel
      : remainingMode
        ? `${withUnit(remainingVal!, unit)} left`
        : withUnit(val, unit));
  const label = row.label || "Usage";
  const explicitTone = resolveGaugeTone(row.tone ?? fallbackTone);
  const activeTone = val === null ? undefined : explicitTone;
  const effectiveTone: J3GaugeTone | undefined = activeTone ?? (isFull ? "danger" : undefined);
  const baseAriaText =
    val === null
      ? unavailableLabel
      : remainingMode
        ? `${withUnit(remainingVal!, unit)} remaining of ${withUnit(safeMax, unit)}`
        : usedMarkPct !== null
          ? `${displayVal} used, expected ${Math.round(usedMarkPct)}%${row.markerLabel ? ` (${row.markerLabel})` : ""}`
          : `${displayVal} of ${withUnit(safeMax, unit)}`;
  const ariaText =
    row.ariaValuetext ||
    (activeTone ? `${baseAriaText}, ${GAUGE_TONE_META[activeTone].spoken}` : baseAriaText);

  const capPos = markPct !== null ? bounded(markPct, 88, 12) : 50;
  const capAlign: "start" | "center" | "end" =
    markPct !== null ? (markPct < 16 ? "start" : markPct > 84 ? "end" : "center") : "center";

  const hasMarkerCap = markPct !== null && Boolean(row.markerLabel);
  const state: ResolvedRow["state"] =
    val === null
      ? "empty"
      : isFull
        ? effectiveTone === "danger"
          ? "danger"
          : "full"
        : isAhead
          ? "ahead"
          : isAtPace
            ? "at-pace"
            : "under-pace";

  const ariaMax = safeMax;
  const ariaNow = clampedVal === null ? 0 : remainingMode ? remainingVal! : clampedVal;

  const countdown = formatGaugeCountdown(row.resetAt, nowMs);
  const caption =
    row.caption && countdown ? `${row.caption} · ${countdown}` : row.caption || countdown || undefined;

  return {
    label,
    caption,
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
    tone: activeTone,
    effectiveTone,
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
    resetAt: { type: [String, Number, Date] as PropType<J3GaugeTime | null | undefined>, default: undefined },
    updatedAt: { type: [String, Number, Date] as PropType<J3GaugeTime | null | undefined>, default: undefined },
    now: { type: [String, Number, Date] as PropType<J3GaugeTime | undefined>, default: undefined },
    unavailable: { type: String, default: undefined },
    mode: { type: String as PropType<J3GaugeMode>, default: "used" },
    modeToggle: { type: Boolean, default: false },
    refreshable: { type: Boolean, default: false },
    refreshing: { type: Boolean, default: false },
    unit: { type: String, default: "%" },
    valueText: { type: String, default: undefined },
    forecast: { type: Number, default: undefined },
    marker: { type: Number, default: undefined },
    markerLabel: { type: String, default: undefined },
    paceWarning: { type: String, default: undefined },
    tone: { type: String as PropType<J3GaugeTone>, default: undefined },
    items: { type: Array as PropType<readonly J3GaugeItem[]>, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: ["update:mode", "refresh"],
  setup(props, { emit }) {
    const selectable = useSelectable("content", () => props.selectable);
    const selectableAttr = computed(() => String(selectable.value));

    const localMode = ref<J3GaugeMode>(props.mode === "remaining" ? "remaining" : "used");
    watch(
      () => props.mode,
      (next) => {
        localMode.value = next === "remaining" ? "remaining" : "used";
      },
    );

    const mounted = ref(false);
    const liveNow = ref<number | null>(null);
    let timer: ReturnType<typeof setInterval> | undefined;

    const hasTimestamps = computed(() => {
      if (props.resetAt != null || props.updatedAt != null) return true;
      return Boolean(props.items?.some((item) => item?.resetAt != null));
    });

    const stopTimer = () => {
      if (timer !== undefined) {
        clearInterval(timer);
        timer = undefined;
      }
    };

    watch(
      () => mounted.value && props.now === undefined && hasTimestamps.value,
      (run) => {
        stopTimer();
        if (!run) return;
        liveNow.value = Date.now();
        timer = setInterval(() => {
          liveNow.value = Date.now();
        }, RELATIVE_TIME_REFRESH);
      },
    );

    onMounted(() => {
      mounted.value = true;
    });

    onBeforeUnmount(() => {
      mounted.value = false;
      stopTimer();
    });

    const resolvedNowMs = computed<number | null>(() => {
      if (props.now !== undefined) return parseGaugeTime(props.now);
      return liveNow.value;
    });

    function onModeChange(next: string | number): void {
      const mode: J3GaugeMode = next === "remaining" ? "remaining" : "used";
      localMode.value = mode;
      emit("update:mode", mode);
    }

    function onRefresh(): void {
      emit("refresh");
    }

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
                resetAt: props.resetAt,
                unavailable: props.unavailable,
                value: props.value,
                max: props.max,
                unit: props.unit,
                valueText: props.valueText,
                marker: props.marker !== undefined ? props.marker : props.forecast,
                markerLabel: props.markerLabel,
                paceWarning: props.paceWarning,
                tone: props.tone,
              },
            ];

      const activeMode = localMode.value;
      const nowMs = resolvedNowMs.value;
      const resolved: ResolvedRow[] = new Array(sourceRows.length);
      let rowWarnText: string | undefined;
      let anyAhead = false;

      for (let i = 0; i < sourceRows.length; i++) {
        const r = resolveRow(sourceRows[i]!, props.tone, activeMode, nowMs, props.unavailable);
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
      const freshness = formatGaugeFreshness(props.updatedAt, nowMs);
      const showHeader = Boolean(props.modeToggle || freshness || props.refreshable);

      return h(
        "div",
        {
          class: ["j3-gauge", { "j3-gauge--stacked": resolved.length > 1 }],
          "data-j3-cmp": "J3Gauge",
          "data-j3-mode": activeMode,
          "data-j3-selectable": selectableAttr.value,
        },
        [
          showHeader
            ? h("div", { class: "j3-gauge-header" }, [
                freshness ? h("span", { class: "j3-gauge-freshness" }, freshness) : null,
                props.modeToggle || props.refreshable
                  ? h("div", { class: "j3-gauge-controls" }, [
                      props.modeToggle
                        ? h(J3Segmented, {
                            class: "j3-gauge-mode",
                            modelValue: activeMode,
                            items: GAUGE_MODE_ITEMS,
                            label: "Usage display",
                            selectable: props.selectable,
                            "onUpdate:modelValue": onModeChange,
                          })
                        : null,
                      props.refreshable
                        ? h(J3Button, {
                            class: "j3-gauge-refresh",
                            variant: "tertiary",
                            icon: "refresh",
                            busy: props.refreshing,
                            "aria-label": "Refresh usage",
                            selectable: props.selectable,
                            onClick: onRefresh,
                          })
                        : null,
                    ])
                  : null,
              ])
            : null,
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
                      "j3-gauge-row--ok": row.effectiveTone === "ok",
                      "j3-gauge-row--warn": row.effectiveTone === "warn",
                      "j3-gauge-row--danger": row.effectiveTone === "danger",
                      "j3-gauge-row--ahead": row.isAhead,
                      "j3-gauge-row--has-marker-cap": row.hasMarkerCap,
                    },
                  ],
                  "data-gauge-state": row.state,
                  "data-gauge-tone": row.tone,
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
                      class: [
                        "j3-gauge-val",
                        {
                          "j3-gauge-val--ok": row.effectiveTone === "ok",
                          "j3-gauge-val--warn": row.effectiveTone === "warn",
                          "j3-gauge-val--danger": row.effectiveTone === "danger",
                        },
                      ],
                    },
                    [
                      row.effectiveTone
                        ? h(
                            "span",
                            {
                              class: row.effectiveTone === "danger" ? "j3-gauge-x" : "j3-gauge-tone-glyph",
                              "aria-hidden": "true",
                            },
                            GAUGE_TONE_META[row.effectiveTone].glyph,
                          )
                        : null,
                      row.displayVal,
                    ],
                  ),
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
