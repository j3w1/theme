import { computed, h, ref, type VNode } from "vue";
import { useSelectable, type J3Selectable } from "../config";
import J3Button from "../components/J3Button.vue";
import J3EmptyState from "../components/J3EmptyState.vue";
import J3ErrorState from "../components/J3ErrorState.vue";
import J3Skeleton from "../components/J3Skeleton.vue";
import J3Table from "../components/J3Table.vue";
import { PLOT_SERIES_PALETTE } from "../metadata/charts";
import { bounded, navigation, numeric, useDrag } from "./charts";

// Shared diagram/plot shell ported from frozen v1.38 plot.js and operations.js.
// Zero module-scope side-effecting allocations; approved v5 tokens only.

export interface OperationsPlotLegendItem {
  readonly label: string;
  readonly color: string;
}

export interface OperationsPlotCommonProps {
  readonly label?: string;
  readonly loading?: boolean;
  readonly error?: string;
  readonly selectable?: J3Selectable;
}

export interface OperationsPlotRenderOptions {
  readonly rootClass: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly (string | number | null)[])[];
  readonly legend?: readonly OperationsPlotLegendItem[];
  readonly marksOnly?: boolean;
  readonly choose: (index: number) => void;
  readonly body: (hot: number) => VNode;
  readonly describe?: (index: number) => string;
}

function isAsciiProtectedAttr(lower: string, extraProtected?: readonly string[]): boolean {
  if (
    lower === "data-j3-cmp" ||
    lower === "data-j3-state" ||
    lower === "data-j3-selectable"
  ) {
    return true;
  }
  if (extraProtected) {
    for (let i = 0; i < extraProtected.length; i++) {
      if (lower === extraProtected[i]) return true;
    }
  }
  return false;
}

function isAllowedRootAttr(key: string, lower: string, extraProtected?: readonly string[]): boolean {
  if (isAsciiProtectedAttr(lower, extraProtected)) return false;
  switch (lower) {
    case "id":
    case "class":
    case "style":
    case "title":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
    case "role":
    case "tabindex":
      return true;
    default:
      if (lower.startsWith("data-")) return true;
      if (lower.startsWith("aria-")) return true;
      return /^on[A-Z]/.test(key) && key !== "onSelect" && key !== "onRetry" && !key.includes(":");
  }
}

/** Filters fallthrough attributes with ASCII case-insensitive protection of internal component semantics. */
export function filterOperationsRootAttrs(
  attrs: Record<string, unknown>,
  baseClass: unknown,
  internal: Record<string, unknown>,
  extraProtected?: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const entries = Object.entries(attrs);
  for (let i = 0; i < entries.length; i++) {
    const [rawKey, value] = entries[i]!;
    const lower = rawKey.toLowerCase();
    if (!isAllowedRootAttr(rawKey, lower, extraProtected)) continue;
    if (Object.hasOwn(internal, lower)) continue;
    out[/^on[A-Z]/.test(rawKey) ? rawKey : lower] = value;
  }
  if (baseClass !== undefined) {
    out.class = out.class ? [baseClass, out.class] : baseClass;
  }
  const internalEntries = Object.entries(internal);
  for (let i = 0; i < internalEntries.length; i++) {
    const [k, v] = internalEntries[i]!;
    out[k] = v;
  }
  return out;
}

const DELEGATED_PROTECTED_ATTRS = [
  "role",
  "aria-busy",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-live",
  "aria-atomic",
  "tabindex",
] as const;

export function useOperationsPlot(config: {
  readonly componentName: string;
  readonly defaultTitle: string;
  readonly props: OperationsPlotCommonProps;
  readonly attrs: Record<string, unknown>;
  readonly onRetry: () => void;
}) {
  const selectable = useSelectable("content", () => config.props.selectable);
  const selectableAttr = computed(() => String(selectable.value));
  const tableView = ref(false);
  const active = ref(-1);
  const keyboardIndex = ref<number | null>(null);
  const drag = useDrag();
  // Native pointer capture outlives the render that started the gesture.
  let handleCapture: ((event: PointerEvent, commit: boolean) => void) | undefined;
  let tracking = false;
  let suppressClick = false;

  function renderDiagram(options: OperationsPlotRenderOptions): VNode {
    const title = config.props.label || config.defaultTitle;

    if (config.props.loading) {
      const delegatedAttrs = filterOperationsRootAttrs(
        config.attrs,
        undefined,
        { "data-j3-state": "loading" },
        DELEGATED_PROTECTED_ATTRS,
      );
      return h(J3Skeleton, {
        ...delegatedAttrs,
        lines: 4,
        label: `Loading ${title}`,
        selectable: selectable.value,
      });
    }

    if (config.props.error) {
      const delegatedAttrs = filterOperationsRootAttrs(
        config.attrs,
        undefined,
        { "data-j3-state": "error" },
        DELEGATED_PROTECTED_ATTRS,
      );
      return h(J3ErrorState, {
        ...delegatedAttrs,
        title: "Data unavailable",
        message: config.props.error,
        retry: true,
        selectable: selectable.value,
        onRetry: config.onRetry,
      });
    }

    const { columns, rows, legend = [], choose, body, rootClass } = options;
    const count = rows.length;
    if (!count) {
      const delegatedAttrs = filterOperationsRootAttrs(
        config.attrs,
        undefined,
        { "data-j3-state": "empty" },
        DELEGATED_PROTECTED_ATTRS,
      );
      return h(J3EmptyState, {
        ...delegatedAttrs,
        title: "No observations",
        message: "Choose another period.",
        selectable: selectable.value,
      });
    }

    // Hover and gaps affect the preview only. A focused slider moves on keys or pointer commit.
    const previewIdx = bounded(active.value, count - 1, -1);
    const activeIdx = bounded(keyboardIndex.value ?? previewIdx, count - 1, 0);
    const describeRow = (k: number): string => {
      if (options.describe) return options.describe(k);
      const row = rows[k];
      if (!row) return "";
      const parts: string[] = [];
      for (let j = 0; j < row.length; j++) {
        const val = row[j];
        parts.push((j ? `${columns[j] ?? ""} ` : "") + numeric(val));
      }
      return parts.join(" · ");
    };
    const update = (k: number): number => {
      const next = bounded(k, count - 1, 0);
      active.value = next;
      return next;
    };

    function keyboardStep(k: number) {
      keyboardIndex.value = update(k);
    }

    function selectPointer(idx: number) {
      if (idx < 0 || idx >= count) return;
      if (keyboardIndex.value !== null) keyboardIndex.value = idx;
      choose(idx);
    }

    function hit(e: MouseEvent | PointerEvent): number {
      const target = e.currentTarget as Element | null;
      if (!target) return activeIdx;
      const direct = (e.target as Element | null)?.closest?.("[data-plot-index]") as HTMLElement | null;
      if (direct && target.contains(direct)) {
        const idx = Number(direct.dataset.plotIndex);
        if (Number.isFinite(idx)) return update(idx);
      }
      if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
        const fromPt = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-plot-index]") as HTMLElement | null;
        if (fromPt && target.contains(fromPt)) {
          const idx = Number(fromPt.dataset.plotIndex);
          if (Number.isFinite(idx)) return update(idx);
        }
      }
      // A horizontal fraction cannot identify a mark in a two-dimensional grid.
      if (options.marksOnly) {
        active.value = -1;
        return -1;
      }
      const box = target.getBoundingClientRect();
      if (!box.width || !Number.isFinite(box.width)) return update(0);
      const isRtl = typeof getComputedStyle === "function" && getComputedStyle(target).direction === "rtl";
      const ratio = isRtl ? (box.right - e.clientX) / box.width : (e.clientX - box.left) / box.width;
      return update(Math.floor(ratio * count));
    }

    handleCapture = (event, commit) => {
      const index = hit(event);
      if (commit) selectPointer(index);
    };

    const sliderAttrs: Record<string, unknown> = {
      role: "slider",
      tabindex: 0,
      "aria-label": title,
      "aria-valuemin": 1,
      "aria-valuemax": count,
      "aria-valuenow": activeIdx + 1,
      "aria-valuetext": describeRow(activeIdx),
      // Replacing the plot with a table or state can remove focus without firing blur.
      onVnodeBeforeUnmount: () => {
        drag.cancel();
        handleCapture = undefined;
        tracking = false;
        suppressClick = false;
        active.value = -1;
        keyboardIndex.value = null;
      },
      onFocus: () => keyboardStep(activeIdx),
      onBlur: () => {
        active.value = -1;
        keyboardIndex.value = null;
      },
      onKeydown: (e: KeyboardEvent) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Escape") {
          active.value = -1;
          keyboardIndex.value = 0;
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          choose(activeIdx);
        } else {
          navigation(e, activeIdx, count, keyboardStep);
        }
      },
      onPointerdown: (e: PointerEvent) => {
        const before = active.value;
        if (
          drag.start(e, {
            move: (ev) => handleCapture?.(ev, false),
            commit: (ev) => {
              suppressClick = true;
              if (ev) handleCapture?.(ev, true);
            },
            restore: () => {
              active.value = before;
            },
            finish: (result) => {
              tracking = drag.isActive();
              if (result !== "commit") {
                suppressClick = true;
              }
            },
          })
        ) {
          tracking = true;
          hit(e);
        }
      },
      onPointermove: (e: PointerEvent) => {
        if (!tracking && !e.buttons) hit(e);
      },
      onPointerleave: () => {
        if (!tracking) active.value = -1;
      },
      onClick: (e: MouseEvent) => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        selectPointer(hit(e));
      },
    };

    const tableCols = columns.map((colLabel, j) => {
      let isNumeric = false;
      for (let r = 0; r < rows.length; r++) {
        const val = rows[r]![j];
        if (typeof val === "number" && Number.isFinite(val)) {
          isNumeric = true;
          break;
        }
      }
      return { key: `col${j}`, label: colLabel, numeric: isNumeric };
    });

    const tableRows = tableView.value
      ? rows.map((row) => {
          const obj: Record<string, string | number | null> = {};
          for (let j = 0; j < row.length; j++) {
            obj[`col${j}`] = row[j] ?? null;
          }
          return obj;
        })
      : [];

    const rootAttrs = filterOperationsRootAttrs(
      config.attrs,
      ["j3-plot", rootClass],
      {
        "data-j3-cmp": config.componentName,
        "data-j3-state": tableView.value ? "table" : "populated",
        "data-j3-selectable": selectableAttr.value,
      },
    );

    return h("div", rootAttrs, [
      h("div", { class: "j3-plot-top" }, [
        h("strong", { class: "j3-plot-title" }, title),
        h(
          J3Button,
          {
            variant: "tertiary",
            class: "j3-plot-toggle",
            selectable: false,
            "aria-pressed": tableView.value,
            onClick: () => {
              tableView.value = !tableView.value;
            },
          },
          () => (tableView.value ? "View as chart" : "View as table"),
        ),
      ]),
      tableView.value
        ? h(J3Table, {
            label: title,
            columns: tableCols,
            rows: tableRows,
            selectable: selectable.value,
          })
        : [
            legend.length
              ? h(
                  "div",
                  { class: "j3-plot-key" },
                  legend.map((entry, idx) =>
                    h("span", { key: `${entry.label}-${idx}` }, [
                      h("i", {
                        class: "j3-plot-dot",
                        "data-state": entry.label,
                        style: { backgroundColor: entry.color || PLOT_SERIES_PALETTE[idx % PLOT_SERIES_PALETTE.length] },
                        "aria-hidden": "true",
                      }),
                      entry.label,
                    ]),
                  ),
                )
              : null,
            h("div", { class: "j3-plot-body", ...sliderAttrs }, [
              body(previewIdx),
              previewIdx >= 0
                ? h("output", {
                    class: "j3-plot-tip j3-plot-tip--operations",
                    role: "tooltip",
                    "aria-live": previewIdx === activeIdx ? "polite" : "off",
                  }, describeRow(previewIdx))
                : null,
            ]),
          ],
    ]);
  }

  return {
    selectable,
    active,
    tableView,
    renderDiagram,
  };
}
