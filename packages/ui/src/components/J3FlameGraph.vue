<script lang="ts">
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  ref,
  type PropType,
  type VNode,
} from "vue";
import { useSelectable, type J3Selectable } from "../config";
import type { J3FlameGraphItem, J3FlameGraphUnit } from "../metadata/operations-charts";
import {
  computeZoomWindow,
  flameAxisTicks,
  flameToneForState,
  formatFlameShare,
  formatFlameTime,
  normalizeFlameGraph,
  NOT_RECORDED,
  type NormalizedFlameSpan,
} from "../primitives/flame-graph";
import { filterOperationsRootAttrs } from "../primitives/operations-plot";
import J3Table from "../primitives/TableCore.vue";
import J3Button from "./J3Button.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type {
  J3FlameGraphEvents,
  J3FlameGraphItem,
  J3FlameGraphProps,
  J3FlameGraphSlots,
  J3FlameGraphUnit,
} from "../metadata/operations-charts";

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

interface VisibleBar {
  readonly span: NormalizedFlameSpan;
  readonly rowIndex: number;
  readonly leftPct: number;
  readonly widthPct: number;
  readonly isAncestor: boolean;
  readonly isZoomed: boolean;
  readonly isZero: boolean;
  readonly narrowTier: "full" | "compact" | "dot";
}

export default /* @__PURE__ */ defineComponent({
  name: "J3FlameGraph",
  inheritAttrs: false,
  props: {
    label: { type: String, default: undefined },
    items: { type: Array as PropType<readonly J3FlameGraphItem[]>, default: undefined },
    unit: { type: String as PropType<J3FlameGraphUnit>, default: "ms" },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3FlameGraphItem, _index: number) => true,
    zoom: (_item: J3FlameGraphItem | null, _index: number | null) => true,
    retry: () => true,
  },
  setup(props, { emit, attrs }) {
    const selectable = useSelectable("content", () => props.selectable);
    const selectableAttr = computed(() => String(selectable.value));
    const tableView = ref(false);
    const zoomId = ref<string | null>(null);
    const activeId = ref<string | null>(null);
    const focusedId = ref<string | null>(null);
    const barRefs = new Map<string, HTMLButtonElement>();

    onBeforeUnmount(() => {
      barRefs.clear();
    });

    function setBarRef(id: string, el: unknown): void {
      if (el instanceof HTMLButtonElement) {
        barRefs.set(id, el);
      } else {
        barRefs.delete(id);
      }
    }

    function focusBar(id: string): void {
      focusedId.value = id;
      activeId.value = id;
      void nextTick(() => {
        barRefs.get(id)?.focus();
      });
    }

    return () => {
      const unit: J3FlameGraphUnit = props.unit === "s" ? "s" : "ms";
      const title = props.label || "Run time";

      if (props.loading) {
        const delegatedAttrs = filterOperationsRootAttrs(
          attrs,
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

      if (props.error) {
        const delegatedAttrs = filterOperationsRootAttrs(
          attrs,
          undefined,
          { "data-j3-state": "error" },
          DELEGATED_PROTECTED_ATTRS,
        );
        return h(J3ErrorState, {
          ...delegatedAttrs,
          title: "Data unavailable",
          message: props.error,
          retry: true,
          selectable: selectable.value,
          onRetry: () => emit("retry"),
        });
      }

      const graph = normalizeFlameGraph(props.items);
      if (graph.entries.length === 0) {
        const delegatedAttrs = filterOperationsRootAttrs(
          attrs,
          undefined,
          { "data-j3-state": "empty" },
          DELEGATED_PROTECTED_ATTRS,
        );
        return h(J3EmptyState, {
          ...delegatedAttrs,
          title: "No observations",
          selectable: selectable.value,
        });
      }

      const zoom = computeZoomWindow(graph, zoomId.value);
      const ticks =
        graph.timedRows.length > 0 ? flameAxisTicks(zoom.windowStart, zoom.windowEnd, unit) : [];

      const visibleRows: { depth: number; laneIndex: number; bars: VisibleBar[] }[] = [];
      const flatVisible: VisibleBar[] = [];

      for (let r = 0; r < graph.timedRows.length; r++) {
        const lane = graph.timedRows[r]!;
        const bars: VisibleBar[] = [];
        for (let i = 0; i < lane.spans.length; i++) {
          const span = lane.spans[i]!;
          const isAncestor = zoom.ancestorIds.has(span.id);
          const isZoomed = zoom.zoomed?.id === span.id;
          const isZero = span.duration === 0;
          let leftPct = 0;
          let widthPct = 100;

          if (isAncestor) {
            leftPct = 0;
            widthPct = 100;
          } else if (zoom.windowDuration > 0 && span.start !== null && span.end !== null) {
            if (isZero) {
              if (span.start < zoom.windowStart || span.start > zoom.windowEnd) {
                if (!isZoomed) continue;
              }
              leftPct = ((span.start - zoom.windowStart) / zoom.windowDuration) * 100;
              widthPct = 0;
            } else {
              if (span.end <= zoom.windowStart || span.start >= zoom.windowEnd) {
                if (!isZoomed) continue;
              }
              const visStart = Math.max(span.start, zoom.windowStart);
              const visEnd = Math.min(span.end, zoom.windowEnd);
              leftPct = ((visStart - zoom.windowStart) / zoom.windowDuration) * 100;
              widthPct = ((visEnd - visStart) / zoom.windowDuration) * 100;
              if (widthPct <= 0 && !isZoomed) continue;
            }
          } else if (zoom.zoomed && !isZoomed && span.start !== zoom.windowStart) {
            continue;
          }

          const clampedLeft = Math.max(0, Math.min(100, leftPct));
          const clampedWidth = Math.max(0, Math.min(100 - clampedLeft, widthPct));
          const narrowTier: "full" | "compact" | "dot" =
            isZero || clampedWidth < 14 ? "dot" : clampedWidth < 36 ? "compact" : "full";

          const bar: VisibleBar = {
            span,
            rowIndex: visibleRows.length,
            leftPct: clampedLeft,
            widthPct: clampedWidth,
            isAncestor,
            isZoomed,
            isZero,
            narrowTier,
          };
          bars.push(bar);
          flatVisible.push(bar);
        }
        if (bars.length > 0) {
          visibleRows.push({ depth: lane.depth, laneIndex: lane.laneIndex, bars });
        }
      }

      const rovingId =
        (focusedId.value && flatVisible.some((b) => b.span.id === focusedId.value)
          ? focusedId.value
          : null) ??
        zoom.zoomed?.id ??
        flatVisible[0]?.span.id ??
        null;

      const activeSpan: NormalizedFlameSpan | null =
        (activeId.value ? graph.byId.get(activeId.value) ?? null : null) ??
        zoom.zoomed ??
        null;

      function setZoom(span: NormalizedFlameSpan | null, moveFocus = false): void {
        if (span === null) {
          const prevId = zoomId.value;
          if (zoomId.value !== null) {
            zoomId.value = null;
            emit("zoom", null, null);
          }
          if (moveFocus) {
            const targetId = prevId ?? flatVisible[0]?.span.id ?? null;
            if (targetId) focusBar(targetId);
          }
          return;
        }
        if (!span.timingRecorded) return;
        zoomId.value = span.id;
        activeId.value = span.id;
        focusedId.value = span.id;
        emit("zoom", span.item, span.originalIndex);
        if (moveFocus) focusBar(span.id);
      }

      function activateTimedSpan(span: NormalizedFlameSpan): void {
        activeId.value = span.id;
        focusedId.value = span.id;
        emit("select", span.item, span.originalIndex);
        setZoom(span);
      }

      function activateUnrecordedSpan(span: NormalizedFlameSpan): void {
        activeId.value = span.id;
        emit("select", span.item, span.originalIndex);
      }

      function onBarKeydown(e: KeyboardEvent, bar: VisibleBar): void {
        const flatIdx = flatVisible.findIndex((b) => b.span.id === bar.span.id);
        if (flatIdx < 0) return;

        if (e.key === "Escape") {
          if (zoom.zoomed) {
            e.preventDefault();
            setZoom(null, true);
          }
          return;
        }

        if (e.key === "Home") {
          e.preventDefault();
          const first = flatVisible[0];
          if (first) focusBar(first.span.id);
          return;
        }

        if (e.key === "End") {
          e.preventDefault();
          const last = flatVisible[flatVisible.length - 1];
          if (last) focusBar(last.span.id);
          return;
        }

        if (e.key === "ArrowRight") {
          e.preventDefault();
          const next = flatVisible[(flatIdx + 1) % flatVisible.length];
          if (next) focusBar(next.span.id);
          return;
        }

        if (e.key === "ArrowLeft") {
          e.preventDefault();
          const prev = flatVisible[(flatIdx - 1 + flatVisible.length) % flatVisible.length];
          if (prev) focusBar(prev.span.id);
          return;
        }

        if (e.key === "ArrowUp") {
          e.preventDefault();
          if (bar.span.parentId && flatVisible.some((b) => b.span.id === bar.span.parentId)) {
            focusBar(bar.span.parentId);
            return;
          }
          if (bar.rowIndex > 0) {
            const targetRow = visibleRows[bar.rowIndex - 1]!.bars;
            const center = bar.leftPct + bar.widthPct / 2;
            const nearest = targetRow.reduce((best, cand) =>
              Math.abs(cand.leftPct + cand.widthPct / 2 - center) <
              Math.abs(best.leftPct + best.widthPct / 2 - center)
                ? cand
                : best,
            );
            focusBar(nearest.span.id);
          }
          return;
        }

        if (e.key === "ArrowDown") {
          e.preventDefault();
          const directChild = flatVisible.find((b) => b.span.parentId === bar.span.id);
          if (directChild) {
            focusBar(directChild.span.id);
            return;
          }
          if (bar.rowIndex < visibleRows.length - 1) {
            const targetRow = visibleRows[bar.rowIndex + 1]!.bars;
            const center = bar.leftPct + bar.widthPct / 2;
            const nearest = targetRow.reduce((best, cand) =>
              Math.abs(cand.leftPct + cand.widthPct / 2 - center) <
              Math.abs(best.leftPct + best.widthPct / 2 - center)
                ? cand
                : best,
            );
            focusBar(nearest.span.id);
          }
        }
      }

      function describeBarAria(bar: VisibleBar): string {
        const s = bar.span;
        const parts: string[] = [`${s.label} ${formatFlameTime(s.duration, unit)}`];
        if (s.worker) parts.push(`worker ${s.worker}`);
        if (s.state) parts.push(`status ${s.state}`);
        const share = formatFlameShare(s.duration, graph.runDuration);
        if (share !== NOT_RECORDED) parts.push(`${share} of run`);
        if (bar.isZoomed) parts.push("zoomed");
        else if (bar.isAncestor) parts.push("ancestor, activate to zoom out");
        return parts.join(", ");
      }

      function formatUnrecordedItemMeta(span: NormalizedFlameSpan): string | null {
        const parts: string[] = [];
        if (span.start !== null) parts.push(`Started ${formatFlameTime(span.start, unit)}`);
        if (span.end !== null) parts.push(`Ended ${formatFlameTime(span.end, unit)}`);
        if (span.duration !== null) parts.push(`Duration ${formatFlameTime(span.duration, unit)}`);
        return parts.length > 0 ? parts.join(" · ") : null;
      }

      function formatUnrecordedReadout(span: NormalizedFlameSpan): string {
        const parts: string[] = [];
        if (span.start !== null) parts.push(`Start ${formatFlameTime(span.start, unit)}`);
        if (span.end !== null) parts.push(`End ${formatFlameTime(span.end, unit)}`);
        if (span.duration !== null) {
          parts.push(`Duration ${formatFlameTime(span.duration, unit)}`);
        } else {
          parts.push(NOT_RECORDED);
        }
        return parts.join(" · ");
      }

      const tableColumns = [
        { key: "label", label: "Step" },
        { key: "worker", label: "Worker" },
        { key: "state", label: "Status" },
        { key: "window", label: "Window", numeric: true },
        { key: "duration", label: "Duration", numeric: true },
        { key: "share", label: "Share", numeric: true },
      ];

      const formatWindowCell = (entry: NormalizedFlameSpan): string => {
        if (entry.start !== null && entry.end !== null) {
          return `${formatFlameTime(entry.start, unit)}–${formatFlameTime(entry.end, unit)}`;
        }
        if (entry.start !== null) {
          return `${formatFlameTime(entry.start, unit)}–—`;
        }
        if (entry.end !== null) {
          return `—–${formatFlameTime(entry.end, unit)}`;
        }
        return "—";
      };

      const tableRows = tableView.value
        ? graph.entries.map((entry) => {
            const share = formatFlameShare(entry.duration, graph.runDuration);
            return {
              label: entry.depth > 0 ? `L${entry.depth} · ${entry.label}` : entry.label,
              worker: entry.worker ?? "—",
              state: entry.state ?? "—",
              window: formatWindowCell(entry),
              duration: formatFlameTime(entry.duration, unit),
              share: share === NOT_RECORDED ? "—" : share,
            };
          })
        : [];

      const rootAttrs = filterOperationsRootAttrs(
        attrs,
        ["j3-plot", "j3-flame-graph"],
        {
          "data-j3-cmp": "J3FlameGraph",
          "data-j3-state": tableView.value ? "table" : "populated",
          "data-j3-selectable": selectableAttr.value,
        },
      );

      const renderReadout = (): VNode => {
        if (!activeSpan) {
          const timedCount = graph.entries.length - graph.unrecorded.length;
          const summaryParts: string[] = [];
          if (graph.runDuration !== null) {
            summaryParts.push(`Total recorded ${formatFlameTime(graph.runDuration, unit)}`);
          } else {
            summaryParts.push("Timing not recorded");
          }
          summaryParts.push(`${timedCount} timed ${timedCount === 1 ? "step" : "steps"}`);
          if (graph.unrecorded.length > 0) {
            summaryParts.push(`${graph.unrecorded.length} not recorded`);
          }
          return h(
            "div",
            { class: "j3-flame-graph-readout", role: "status", "aria-live": "polite" },
            [
              h("span", { class: "j3-flame-graph-readout-summary" }, summaryParts.join(" · ")),
              graph.timedRows.length > 0
                ? h("span", { class: "j3-flame-graph-readout-hint" }, "Select a bar to zoom")
                : null,
            ],
          );
        }

        const metrics: string[] = [];
        if (activeSpan.timingRecorded) {
          const durText = formatFlameTime(activeSpan.duration, unit);
          const shareText = formatFlameShare(activeSpan.duration, graph.runDuration);
          metrics.push(shareText !== NOT_RECORDED ? `${durText} (${shareText})` : durText);
          if (
            activeSpan.selfDuration !== null &&
            activeSpan.duration !== null &&
            activeSpan.selfDuration < activeSpan.duration
          ) {
            metrics.push(`self ${formatFlameTime(activeSpan.selfDuration, unit)}`);
          }
          if (zoom.zoomed && zoom.zoomed.id !== activeSpan.id && !zoom.ancestorIds.has(activeSpan.id)) {
            const winShare = formatFlameShare(activeSpan.duration, zoom.windowDuration);
            if (winShare !== NOT_RECORDED) metrics.push(`${winShare} of view`);
          }
        } else {
          metrics.push(formatUnrecordedReadout(activeSpan));
        }
        if (activeSpan.detail) metrics.push(activeSpan.detail);

        return h(
          "div",
          { class: "j3-flame-graph-readout", role: "status", "aria-live": "polite" },
          [
            h("strong", { class: "j3-flame-graph-readout-name" }, activeSpan.label),
            activeSpan.worker
              ? h("span", { class: "j3-flame-graph-readout-worker" }, activeSpan.worker)
              : null,
            activeSpan.state
              ? h(J3Status, {
                  state: activeSpan.state,
                  size: "sm",
                  variant: "tinted",
                })
              : null,
            h("span", { class: "j3-flame-graph-readout-metrics" }, metrics.join(" · ")),
          ],
        );
      };

      const renderFlameBody = (): VNode => {
        if (visibleRows.length === 0) {
          return h(
            "p",
            { class: "j3-flame-graph-notice" },
            "No step has recorded start and end times. Steps without recorded timing are listed below.",
          );
        }

        return h(
          "div",
          {
            class: "j3-flame-graph-canvas",
            role: "region",
            "aria-label": `${title} flame graph`,
            onPointerleave: () => {
              if (!focusedId.value) activeId.value = null;
            },
          },
          [
            h("div", { class: "j3-flame-graph-axis", "aria-hidden": "true" }, [
              h("span", { class: "j3-flame-graph-depth-head" }, "Depth"),
              h(
                "div",
                { class: "j3-flame-graph-ticks" },
                ticks.map((tick) =>
                  h(
                    "span",
                    {
                      key: tick.percent,
                      class: "j3-flame-graph-tick",
                      style: { insetInlineStart: `${tick.percent}%` },
                    },
                    tick.text,
                  ),
                ),
              ),
            ]),
            ...(() => {
              const seenDepths = new Set<number>();
              return visibleRows.map((row, rIdx) => {
                const showDepth = !seenDepths.has(row.depth);
                seenDepths.add(row.depth);
                return h(
                  "div",
                  {
                    key: `depth-${row.depth}-lane-${row.laneIndex}`,
                    class: "j3-flame-graph-row",
                    "data-depth": row.depth,
                    "data-lane": row.laneIndex,
                  },
                  [
                    h(
                      "span",
                      { class: "j3-flame-graph-depth", "aria-hidden": "true" },
                      showDepth ? `L${row.depth}` : "",
                    ),
                    h(
                      "div",
                      { class: "j3-flame-graph-lane" },
                      row.bars.map((bar) => {
                        const tone = flameToneForState(bar.span.state);
                        const isActive = activeId.value === bar.span.id;
                        return h(
                          "button",
                          {
                            key: bar.span.id,
                            ref: (el: unknown) => setBarRef(bar.span.id, el),
                            type: "button",
                            class: [
                              "j3-flame-graph-bar",
                              {
                                "j3-flame-graph-bar--active": isActive,
                                "j3-flame-graph-bar--zoomed": bar.isZoomed,
                                "j3-flame-graph-bar--ancestor": bar.isAncestor,
                                "j3-flame-graph-bar--zero": bar.isZero,
                              },
                            ],
                            tabindex: rovingId === bar.span.id ? 0 : -1,
                            "data-span-id": bar.span.id,
                            "data-tone": tone,
                            "data-state": bar.span.state ?? undefined,
                            "data-narrow": bar.narrowTier,
                            "aria-label": describeBarAria(bar),
                            "aria-pressed": bar.isZoomed ? "true" : undefined,
                            style: {
                              insetInlineStart: bar.isZero
                                ? `min(${bar.leftPct}%, calc(100% - 10px))`
                                : `${bar.leftPct}%`,
                              width: bar.isZero ? undefined : `${bar.widthPct}%`,
                            },
                            onPointerenter: () => {
                              activeId.value = bar.span.id;
                            },
                            onFocus: () => {
                              focusedId.value = bar.span.id;
                              activeId.value = bar.span.id;
                            },
                            onBlur: () => {
                              if (focusedId.value === bar.span.id) {
                                focusedId.value = null;
                              }
                            },
                            onKeydown: (e: KeyboardEvent) => onBarKeydown(e, bar),
                            onClick: () => activateTimedSpan(bar.span),
                          },
                          [
                            h("span", { class: "j3-flame-graph-dot", "aria-hidden": "true" }),
                            h("span", { class: "j3-flame-graph-bar-label" }, bar.span.label),
                            " ",
                            h(
                              "span",
                              { class: "j3-flame-graph-bar-time" },
                              formatFlameTime(bar.span.duration, unit),
                            ),
                          ],
                        );
                      }),
                    ),
                  ],
                );
              });
            })(),
          ],
        );
      };

      const renderUnrecorded = (): VNode | null => {
        if (graph.unrecorded.length === 0) return null;
        return h("div", { class: "j3-flame-graph-unrecorded" }, [
          h(
            "div",
            { class: "j3-flame-graph-unrecorded-head" },
            `Timing not recorded (${graph.unrecorded.length})`,
          ),
          h(
            "ul",
            { class: "j3-flame-graph-unrecorded-list" },
            graph.unrecorded.map((span) =>
              h(
                "li",
                {
                  key: span.id,
                  class: "j3-flame-graph-unrecorded-item",
                },
                [
                  h(
                    "button",
                    {
                      type: "button",
                      class: [
                        "j3-flame-graph-unrecorded-btn",
                        { "j3-flame-graph-unrecorded-btn--active": activeId.value === span.id },
                      ],
                      "data-span-id": span.id,
                      onPointerenter: () => {
                        activeId.value = span.id;
                      },
                      onFocus: () => {
                        activeId.value = span.id;
                      },
                      onClick: () => activateUnrecordedSpan(span),
                    },
                    [
                      h("span", { class: "j3-flame-graph-unrecorded-label" }, span.label),
                      span.worker
                        ? h("span", { class: "j3-flame-graph-unrecorded-worker" }, span.worker)
                        : null,
                      span.state
                        ? h(J3Status, { state: span.state, size: "sm", variant: "tinted" })
                        : null,
                      (() => {
                        const meta = formatUnrecordedItemMeta(span);
                        return meta
                          ? h("span", { class: "j3-flame-graph-unrecorded-value" }, meta)
                          : null;
                      })(),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ]);
      };

      return h("div", rootAttrs, [
        h("div", { class: "j3-plot-top" }, [
          h("strong", { class: "j3-plot-title" }, title),
          h("div", { class: "j3-flame-graph-actions" }, [
            zoom.zoomed && !tableView.value
              ? h(
                  J3Button,
                  {
                    variant: "tertiary",
                    class: "j3-flame-graph-reset",
                    selectable: false,
                    onClick: () => setZoom(null, true),
                  },
                  () => "Reset zoom",
                )
              : null,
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
        ]),
        tableView.value
          ? h(J3Table, {
              label: title,
              columns: tableColumns,
              rows: tableRows,
              selectable: selectable.value,
            })
          : [
              zoom.zoomed
                ? h(
                    "nav",
                    {
                      class: "j3-flame-graph-trail",
                      "aria-label": "Zoom path",
                    },
                    [
                      h(
                        "button",
                        {
                          type: "button",
                          class: "j3-flame-graph-crumb",
                          onClick: () => setZoom(null, true),
                        },
                        `All steps (${formatFlameTime(graph.runDuration, unit)})`,
                      ),
                      ...zoom.ancestors.flatMap((anc) => [
                        h("span", { class: "j3-flame-graph-sep", "aria-hidden": "true" }, "›"),
                        h(
                          "button",
                          {
                            key: anc.id,
                            type: "button",
                            class: "j3-flame-graph-crumb",
                            onClick: () => setZoom(anc, true),
                          },
                          anc.label,
                        ),
                      ]),
                      h("span", { class: "j3-flame-graph-sep", "aria-hidden": "true" }, "›"),
                      h(
                        "span",
                        {
                          class: "j3-flame-graph-crumb-current",
                          "aria-current": "location",
                        },
                        `${zoom.zoomed.label} (${formatFlameTime(zoom.zoomed.duration, unit)})`,
                      ),
                    ],
                  )
                : null,
              renderFlameBody(),
              renderReadout(),
              renderUnrecorded(),
            ],
      ]);
    };
  },
});
</script>
