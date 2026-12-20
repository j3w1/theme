import { h, onBeforeUnmount, type VNode } from "vue";
import { moneyFill, numberText } from "./money";
import {
  CHART_SERIES_PALETTE,
  HBAR_SERIES_PALETTE,
  PLOT_SERIES_PALETTE,
  type J3ChartItem,
  type J3ChartItemObject,
  type J3ChartSeries,
  type J3ChartType,
  type J3ChartValueEntry,
  type J3ChartValueObject,
} from "../metadata/charts";

// Shared chart primitives ported from frozen v1.38 parts.js, drag.js, numbers.js, plot.js and chart-i4.js.
// Every colour reference uses approved v5 tokens; zero blue tokens in chart series (star 314).

export function bounded(n: unknown, max = 100, min = 0): number {
  return Math.min(max, Math.max(min, Number(n) || 0));
}

export function withUnit(value: number, unit = "", digits?: number): string {
  const suffix = unit.trim();
  return numberText(value, digits) + (suffix && suffix !== "%" ? " " : "") + suffix;
}

export function numeric(v: unknown): string {
  return typeof v === "number" ? numberText(v) : String(v ?? "—");
}

export function isItemObject(x: unknown): x is J3ChartItemObject {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function isValueObject(x: unknown): x is J3ChartValueObject {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function itemNumber(x: unknown): number {
  if (isValueObject(x)) return Number(x.value) || 0;
  return Number(x) || 0;
}

export function itemMissing(v: unknown): boolean {
  return v == null || (isValueObject(v) && v.value === null);
}

export function itemLabel(x: unknown): string {
  if (isValueObject(x)) return x.label ?? x.title ?? x.name ?? String(x ?? "");
  return String(x ?? "");
}

export function plotName(x: J3ChartItem, i: number): string {
  if (isItemObject(x) && x.label) return x.label;
  return String(i + 1);
}

export function seriesName(x: J3ChartSeries | undefined, i: number): string {
  if (typeof x === "string" && x) return x;
  if (typeof x === "object" && x?.label) return x.label;
  return `Series ${i + 1}`;
}

export function seriesValues(x: J3ChartItem): readonly J3ChartValueEntry[] {
  if (Array.isArray(x)) return x as readonly J3ChartValueEntry[];
  if (isItemObject(x)) {
    if (x.bars) return x.bars;
    if (x.values) return x.values;
    return [x.value !== undefined ? x.value : x];
  }
  return [x as J3ChartValueEntry];
}

export function paintSeries(x: unknown, i: number): string {
  const obj = isValueObject(x) ? x : null;
  return moneyFill(obj) || obj?.color || CHART_SERIES_PALETTE[i % CHART_SERIES_PALETTE.length]!;
}

export function seriesMoneyFill(x: J3ChartSeries | undefined): string | null {
  return typeof x === "object" && x ? moneyFill(x) : null;
}

export function navigation(
  e: KeyboardEvent,
  index: number,
  count: number,
  choose: (next: number) => void,
): void {
  const action: Record<string, number> = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    Home: 0,
    End: count - 1,
  };
  if (!count || !Object.hasOwn(action, e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  choose((action[e.key]! + count) % count);
}

export function press(e: KeyboardEvent, fn: () => void): void {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn();
  }
}

export interface DragCallbacks {
  move?: (ev: PointerEvent) => void;
  commit?: (ev?: PointerEvent | null) => void;
  restore?: () => void;
  finish?: (result: "commit" | "cancel" | "lost") => void;
}

/** One pointer transaction per capture; Escape cancels, lost capture cleans up, SSR-safe. */
export function useDrag() {
  const active = new Map<number, (ev: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancel(): void {
    for (const end of [...active.values()]) end(null, "cancel");
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
  });

  function escape(e: KeyboardEvent): void {
    if (e.key !== "Escape" || !active.size) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    cancel();
  }

  return (e: PointerEvent, { move, commit, restore, finish }: DragCallbacks): boolean => {
    if (e.button !== 0 || active.has(e.pointerId)) return false;
    const node = e.currentTarget as Element | null;
    if (!node) return false;
    const id = e.pointerId;
    if (typeof node.setPointerCapture === "function") {
      try {
        node.setPointerCapture(id);
      } catch {
        // Synthetic pointer events in unit tests may not have an active pointer id.
      }
    }
    const track = (ev: Event) => {
      const pe = ev as PointerEvent;
      if (pe.pointerId === id) move?.(pe);
    };
    const end = (ev: Event | null, reason?: "commit" | "cancel" | "lost") => {
      const pe = ev as PointerEvent | null;
      if (!active.has(id) || (pe && pe.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
        node.removeEventListener(type, end);
      }
      if (!active.size && typeof window !== "undefined") {
        window.removeEventListener("keydown", escape, true);
      }
      if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(id)) {
        node.releasePointerCapture(id);
      }
      const result: "commit" | "cancel" | "lost" =
        reason || (pe?.type === "pointerup" ? "commit" : pe?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") commit?.(pe);
      if (result === "cancel") restore?.();
      finish?.(result);
    };
    active.set(id, end);
    node.addEventListener("pointermove", track);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      node.addEventListener(type, end);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", escape, true);
    }
    return true;
  };
}

export function svgText(
  x: number,
  y: number,
  s: string | number,
  anchor: "start" | "middle" | "end" = "middle",
  ink = "var(--color-v5-muted)",
  size = 11,
): VNode {
  return h("text", { x, y, "text-anchor": anchor, fill: ink, "font-size": size }, String(s));
}

export function svgRect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  props: Record<string, unknown> = {},
): VNode {
  return h("rect", { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, ...props });
}

export const EXTRA_CHART_TYPES: readonly J3ChartType[] = ["hbar", "gauge"];

export function renderExtraChart(
  p: {
    items: readonly J3ChartItem[];
    type: J3ChartType;
    label?: string;
    max?: number;
    unit?: string;
  },
  onSelect: (item: J3ChartItem, index: number, seriesIndex: number) => void,
  selectableAttr: string,
): VNode | null {
  const data = p.items || [];
  const unit = p.unit || "";

  if (p.type === "hbar") {
    const maximum = p.max || Math.max(1, ...data.map(itemNumber));
    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-hbar"],
        "data-j3-selectable": selectableAttr,
      },
      [
        h(
          "div",
          { class: "j3-hbars", role: "group", "aria-label": p.label || "Horizontal bar chart" },
          data.map((x, i) => {
            const obj = isItemObject(x) ? x : null;
            const name = obj?.label ?? String(i + 1);
            const value = itemNumber(x);
            return h(
              "button",
              {
                type: "button",
                class: "j3-hbar",
                onKeydown: (e: KeyboardEvent) => {
                  const target = e.currentTarget as HTMLElement | null;
                  const parent = target?.parentElement;
                  navigation(e, i, data.length, (k) => {
                    (parent?.children[k] as HTMLElement | undefined)?.focus();
                  });
                },
                onClick: () => onSelect(x, i, 0),
              },
              [
                h("span", { class: "j3-hbar-name" }, name),
                h(
                  "span",
                  { class: "j3-hbar-track", "aria-hidden": "true" },
                  h("i", {
                    style: {
                      width: `${(value / maximum) * 100}%`,
                      background: obj?.color || HBAR_SERIES_PALETTE[Math.min(i, 2)],
                    },
                  }),
                ),
                h("span", { class: "j3-hbar-value" }, withUnit(value, unit)),
              ],
            );
          }),
        ),
      ],
    );
  }

  if (p.type === "gauge") {
    const first = data[0];
    const v = itemNumber(first);
    const maximum = p.max || 100;
    const frac = Math.max(0, Math.min(1, v / maximum));
    const r = 86;
    const cx = 110;
    const cy = 104;
    const start = (Math.PI * 7) / 6;
    const sweep = (Math.PI * 4) / 3;
    const pt = (a: number): [number, number] => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    const arc = (a0: number, a1: number) => {
      const [x0, y0] = pt(a0);
      const [x1, y1] = pt(a1);
      return `M${x0} ${y0}A${r} ${r} 0 ${a0 - a1 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
    };
    const detail = (isItemObject(first) && first.detail) || `${numberText(v)} / ${withUnit(maximum, unit)}`;
    return h(
      "figure",
      {
        class: ["j3-chart", "j3-chart-gauge"],
        "data-j3-selectable": selectableAttr,
      },
      [
        h(
          "svg",
          {
            viewBox: "0 0 220 160",
            role: "meter",
            "aria-label": p.label || "Gauge",
            "aria-valuenow": v,
            "aria-valuemin": 0,
            "aria-valuemax": maximum,
          },
          [
            h("path", {
              d: arc(start, start - sweep),
              stroke: "var(--color-v5-track)",
              "stroke-width": 12,
              fill: "none",
              "stroke-linecap": "round",
            }),
            frac
              ? h("path", {
                  d: arc(start, start - sweep * frac),
                  stroke: "var(--color-v5-accent)",
                  "stroke-width": 12,
                  fill: "none",
                  "stroke-linecap": "round",
                })
              : null,
            svgText(cx, cy + 4, `${Math.floor(frac * 100)}%`, "middle", "var(--color-v5-heading)", 24),
            svgText(cx, cy + 26, detail, "middle", "var(--color-v5-text)", 12),
          ],
        ),
      ],
    );
  }

  return null;
}

export function plotAxes(
  width: number,
  height: number,
  low: number,
  high: number,
  labels: readonly string[],
  digits?: number,
) {
  const fmt = (v: number) => numberText(v, digits);
  const left = 10 + Math.max(fmt(low).length, fmt(high).length) * 7;
  const right = width - 8;
  const top = 12;
  const bottom = height - 28;
  const step = (right - left) / Math.max(1, labels.length);
  const x = (i: number) => left + step * (i + 0.5);
  const y = (v: number) => bottom - ((v - low) / (high - low || 1)) * (bottom - top);
  const grid: VNode[] = [0, 0.5, 1].map((t) => {
    const value = low + (high - low) * t;
    const yy = y(value);
    return h("g", [
      h("line", { x1: left, x2: right, y1: yy, y2: yy, stroke: "var(--color-v5-track)" }),
      h("text", { x: left - 8, y: yy + 4, "text-anchor": "end" }, fmt(value)),
    ]);
  });
  const maxLabel = Math.max(1, ...labels.map((l) => String(l).length)) * 7 + 12;
  const skip = Math.max(1, Math.ceil(maxLabel / Math.max(1, step)));
  labels.forEach((txt, i) => {
    if (i % skip === 0) {
      grid.push(
        h(
          "text",
          {
            x: bounded(x(i), width - 4 - String(txt).length * 3.5, String(txt).length * 3.5 + 4),
            y: height - 6,
            "text-anchor": "middle",
          },
          txt,
        ),
      );
    }
  });
  const cross = (i: number) =>
    i < 0 ? null : h("line", { x1: x(i), x2: x(i), y1: top, y2: bottom, stroke: "var(--color-v5-subtle)", "stroke-width": 1 });
  return { grid, x, y, step, left, right, bottom, top, cross };
}

export function drawSpecialSeries(
  p: { items: readonly J3ChartItem[]; type: J3ChartType; height?: number; unit?: string; max?: number },
  width: number,
  hot: number,
): VNode {
  const { items, type, height, max } = p;
  const candle = type === "candlestick";
  const water = type === "waterfall";
  const stack = type === "stacked";
  const hist = type === "histogram";
  const combo = type === "combo";
  const hgt = Math.max(144, height || 184);
  const bars = items.map((item) => seriesValues(item).map((v) => itemNumber(v)));
  let total = 0;
  const flow = items.map((v, i) => {
    const from = isItemObject(v) && v.total ? 0 : total;
    total = from + (bars[i]?.[0] ?? 0);
    return [from, total] as const;
  });
  const all = candle
    ? items.flatMap((v) => (isItemObject(v) ? [Number(v.low) || 0, Number(v.high) || 0] : [0, 0]))
    : water
      ? flow.flat()
      : stack
        ? bars.map((a) => a.reduce((x, y) => x + y, 0))
        : bars.flat();
  const low = candle ? Math.min(...all) : Math.min(0, ...all);
  const high = Math.max(low + 0.0001, ...all, max ?? -Infinity, ...(candle ? [] : [0]));
  const { grid, x, y, step, cross } = plotAxes(width, hgt, low, high, items.map(plotName), candle ? 4 : undefined);
  const marks: VNode[] = [];
  const bar = (i: number, from: number, to: number, color: string, w = step * 0.58, xx = x(i)) =>
    h("rect", {
      x: xx - w / 2,
      y: Math.min(y(from), y(to)),
      width: Math.max(0.5, w),
      height: Math.max(1, Math.abs(y(to) - y(from))),
      rx: hist ? 0 : Math.min(3, w / 3),
      fill: color,
    });
  const drawLine = (j: number, color: string) => {
    marks.push(
      h("polyline", {
        points: bars.map((v, i) => `${x(i)},${y(v[j] ?? v[0] ?? 0)}`).join(" "),
        stroke: color,
        "stroke-width": 2,
        fill: "none",
        "stroke-linejoin": "round",
      }),
    );
    bars.forEach((v, i) =>
      marks.push(
        h("circle", {
          cx: x(i),
          cy: y(v[j] ?? v[0] ?? 0),
          r: i === hot ? 4 : 2.5,
          fill: color,
        }),
      ),
    );
  };

  if (type === "multi-line") {
    const maxLen = Math.max(0, ...bars.map((a) => a.length));
    for (let j = 0; j < maxLen; j++) {
      drawLine(j, PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!);
    }
  } else {
    items.forEach((v, i) => {
      if (candle && isItemObject(v)) {
        const open = Number(v.open) || 0;
        const close = Number(v.close) || 0;
        const lo = Number(v.low) || 0;
        const hi = Number(v.high) || 0;
        const color = close >= open ? PLOT_SERIES_PALETTE[0]! : PLOT_SERIES_PALETTE[1]!;
        marks.push(
          h("line", { x1: x(i), x2: x(i), y1: y(hi), y2: y(lo), stroke: color, "stroke-width": 1.5 }),
          bar(i, open, close, color, Math.min(26, step * 0.55)),
        );
      } else if (water) {
        const [a, b] = flow[i]!;
        const isTotal = isItemObject(v) && Boolean(v.total);
        if (i && !isTotal) {
          marks.push(
            h("line", {
              x1: x(i - 1) + step * 0.29,
              x2: x(i) - step * 0.29,
              y1: y(a),
              y2: y(a),
              stroke: "var(--color-v5-muted)",
            }),
          );
        }
        marks.push(bar(i, a, b, isTotal ? PLOT_SERIES_PALETTE[3]! : b >= a ? PLOT_SERIES_PALETTE[0]! : PLOT_SERIES_PALETTE[1]!));
      } else if (stack) {
        let acc = 0;
        bars[i]!.forEach((n, j) => {
          marks.push(bar(i, acc, acc + n, PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!));
          acc += n;
        });
      } else if (type === "grouped" || type === "grouped-bar") {
        const w = (step * 0.74) / Math.max(1, bars[i]!.length);
        bars[i]!.forEach((n, j) =>
          marks.push(bar(i, 0, n, PLOT_SERIES_PALETTE[j % PLOT_SERIES_PALETTE.length]!, w * 0.87, x(i) + w * (j - (bars[i]!.length - 1) / 2))),
        );
      } else {
        marks.push(
          bar(
            i,
            0,
            bars[i]?.[0] ?? 0,
            hist ? (hot === i ? PLOT_SERIES_PALETTE[0]! : PLOT_SERIES_PALETTE[3]!) : PLOT_SERIES_PALETTE[0]!,
            hist ? step - 1 : step * 0.62,
          ),
        );
      }
    });
  }
  if (combo) drawLine(1, PLOT_SERIES_PALETTE[1]!);
  return h("svg", { class: "j3-plot-svg", viewBox: `0 0 ${width} ${hgt}`, "aria-hidden": "true" }, [
    ...grid,
    ...marks,
    cross(hot),
  ]);
}
