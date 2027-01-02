<script lang="ts">
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onMounted,
  onUnmounted,
  onUpdated,
  ref,
  watch,
  type PropType,
  type SlotsType,
  type VNodeChild,
} from "vue";
import { useSelectable, type J3Selectable } from "../config";
import type {
  J3GraphDensity,
  J3NodeChipSlotProps,
  J3NodeChipSlots,
} from "../metadata/graph";
import { resolveNodeColor } from "../primitives/graph";
import J3Icon from "./J3Icon.vue";
import J3Status, { type J3StatusState } from "./J3Status.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type {
  J3GraphDensity,
  J3NodeChipEvents,
  J3NodeChipProps,
  J3NodeChipSlotProps,
  J3NodeChipSlots,
} from "../metadata/graph";

function collectLineText(line: Element, skipStatus: boolean, separator: string): string {
  const parts: string[] = [];
  const doc = line.ownerDocument;
  const walker = doc.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const skipSelector = skipStatus ? '[role="tooltip"], .j3-tooltip-tip, .j3-status' : '[role="tooltip"], .j3-tooltip-tip';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue?.trim();
    if (!text) continue;
    const parent = node.parentElement;
    if (parent && parent.closest(skipSelector)) continue;
    parts.push(text);
  }
  return parts.join(separator);
}

const ROLE_ICONS: Readonly<Record<string, string>> = {
  director: "director",
  lead: "lead",
  orchestrator: "orchestrator",
  coordinator: "orchestrator",
  worker: "code",
  builder: "code",
  reviewer: "reviewer",
  scout: "scout",
  designer: "edit",
  analyst: "analyst",
  challenger: "challenger",
  concierge: "send",
  orders: "carton",
};

function roleIconName(role: string | undefined): string {
  const key = role?.trim().toLowerCase();
  return key && Object.hasOwn(ROLE_ICONS, key) ? ROLE_ICONS[key] : "grid";
}

function formatUsage(
  counts: string | number | undefined,
  context: string | number | undefined,
  tokens: string | number | undefined,
): string | undefined {
  const parts: string[] = [];
  if (counts != null) {
    if (typeof counts === "number") {
      if (Number.isFinite(counts)) parts.push(String(counts));
    } else if (counts.trim() !== "") {
      parts.push(counts.trim());
    }
  }
  if (context != null) {
    if (typeof context === "number") {
      if (Number.isFinite(context)) parts.push(`${context}% ctx`);
    } else if (context.trim() !== "") {
      parts.push(context.trim());
    }
  }
  if (tokens != null) {
    if (typeof tokens === "number") {
      if (Number.isFinite(tokens)) parts.push(`${tokens} tok`);
    } else if (tokens.trim() !== "") {
      parts.push(tokens.trim());
    }
  }
  return parts.length ? parts.join(" · ") : undefined;
}

export default /* @__PURE__ */ defineComponent({
  name: "J3NodeChip",
  props: {
    label: { type: String, default: undefined },
    title: { type: String, default: undefined },
    role: { type: String, default: undefined },
    state: { type: String, default: undefined },
    time: { type: String, default: undefined },
    model: { type: String, default: undefined },
    meta: { type: String, default: undefined },
    counts: { type: [String, Number] as PropType<string | number>, default: undefined },
    context: { type: [String, Number] as PropType<string | number>, default: undefined },
    tokens: { type: [String, Number] as PropType<string | number>, default: undefined },
    selected: { type: Boolean, default: false },
    density: { type: String as PropType<J3GraphDensity>, default: "default" },
    color: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: () => true,
  },
  slots: Object as SlotsType<J3NodeChipSlots>,
  setup(props, { slots, emit, attrs }) {
    const selectable = useSelectable("content", () => props.selectable);
    const el = ref<HTMLButtonElement | null>(null);
    const focused = ref(false);
    const shown = ref("");
    const tipText = ref("");
    const weak = ref(false);
    const dotInk = ref<string | undefined>(undefined);
    const colorCss = ref<string | undefined>(undefined);
    let resizer: ResizeObserver | null = null;
    let unmounted = false;

    const compact = computed(() => props.density === "compact");

    // Resolve identity colour deterministically during SSR/hydration; host CSS vars resolve post-mount.
    const syncColor = (): void => {
      const resolved = resolveNodeColor(props.color, el.value);
      if (!resolved) {
        colorCss.value = undefined;
        weak.value = false;
        dotInk.value = undefined;
        return;
      }
      colorCss.value = resolved.css;
      weak.value = resolved.weak;
      dotInk.value = resolved.dotCss;
    };

    syncColor();
    watch(() => props.color, syncColor, { flush: "post" });

    const isLineClipped = (line: Element): boolean => {
      const ink = line.querySelector<HTMLElement>(".j3-node-chip-ink");
      if (!ink) return false;
      if (ink.scrollWidth > line.clientWidth + 1 || ink.scrollWidth > ink.clientWidth + 1) return true;
      for (const child of ink.querySelectorAll<HTMLElement>("*")) {
        if (child.scrollWidth > child.clientWidth + 1) return true;
      }
      return false;
    };

    const readRenderedLines = (): void => {
      const button = el.value;
      if (!button || !compact.value || unmounted) return;
      const lines = [...button.querySelectorAll(".j3-node-chip-line")];
      const full = lines
        .map((line) => collectLineText(line, false, " "))
        .filter(Boolean)
        .join(" ");
      if (full !== shown.value) shown.value = full;

      const cut = lines
        .filter((line) => isLineClipped(line))
        .map((line) => collectLineText(line, true, " · "))
        .filter(Boolean)
        .join(" · ");

      const heading = button.querySelector(".j3-node-chip-line--title strong")?.textContent?.trim();
      const tip = cut || heading || full;
      if (tip !== tipText.value) tipText.value = tip;
    };

    let pendingRead = false;
    const queueRead = (): void => {
      if (pendingRead || !compact.value || unmounted) return;
      pendingRead = true;
      void nextTick(() => {
        pendingRead = false;
        readRenderedLines();
      });
    };

    const syncObserver = (): void => {
      resizer?.disconnect();
      if (!compact.value || !el.value || typeof ResizeObserver !== "function" || unmounted) return;
      if (!resizer) resizer = new ResizeObserver(queueRead);
      resizer.observe(el.value);
    };

    onMounted(() => {
      syncColor();
      syncObserver();
      readRenderedLines();
      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!unmounted) queueRead();
        });
      }
    });
    onUpdated(readRenderedLines);
    watch(compact, () => {
      syncObserver();
      queueRead();
    }, { flush: "post" });
    onUnmounted(() => {
      unmounted = true;
      resizer?.disconnect();
      resizer = null;
    });

    return () => {
      const arg: J3NodeChipSlotProps = { node: props };
      const hasColor = Boolean(colorCss.value);
      const bodyClass = [
        "j3-node-chip-body",
        {
          "j3-node-chip-body--has-color": hasColor,
          "j3-node-chip-body--weak-color": hasColor && weak.value,
        },
      ];
      const bodyStyle = hasColor
        ? {
            "--_j3-node-color": colorCss.value,
            "--_j3-node-icon-color": dotInk.value ?? colorCss.value,
          }
        : undefined;

      const selectableProp = props.selectable !== undefined ? { selectable: props.selectable } : {};
      const metaFallback = [props.role, props.model].filter(Boolean).join(" · ");
      const metaSlot = slots.meta?.(arg) as VNodeChild | undefined;
      const metaContent: VNodeChild = metaSlot ?? (props.meta !== undefined ? props.meta : metaFallback || undefined);
      const usageFallback = formatUsage(props.counts, props.context, props.tokens);
      const countsSlot = slots.counts?.(arg) as VNodeChild | undefined;
      const countsContent: VNodeChild = countsSlot ?? usageFallback;
      const hasCounts = countsSlot !== undefined || usageFallback !== undefined;
      const timeContent: VNodeChild = (slots.time?.(arg) as VNodeChild | undefined) ?? props.time;
      const titleContent: VNodeChild =
        (slots.title?.(arg) as VNodeChild | undefined) ??
        (slots.label?.(arg) as VNodeChild | undefined) ??
        props.title ??
        props.label;
      const glyphContent = (size: number): VNodeChild =>
        h(
          "span",
          { class: "j3-node-chip-glyph", "aria-hidden": "true" },
          (slots.glyph?.(arg) as VNodeChild | undefined) ??
            h(J3Icon, { name: roleIconName(props.role), size, ...selectableProp }),
        );
      const statusContent: VNodeChild =
        (slots.state?.(arg) as VNodeChild | undefined) ??
        h(J3Status, { state: (props.state || "unknown") as J3StatusState, ...selectableProp });

      if (compact.value) {
        const renderLine = (modifier: string, contents: VNodeChild): VNodeChild =>
          h("span", { class: ["j3-node-chip-line", modifier] }, h("span", { class: "j3-node-chip-ink" }, [contents]));

        const propParts = [
          props.title || props.label,
          props.state,
          typeof metaContent === "string" ? metaContent : metaFallback || undefined,
          typeof timeContent === "string" ? timeContent : undefined,
          typeof countsContent === "string" || typeof countsContent === "number" ? String(countsContent) : undefined,
        ].filter((part): part is string => typeof part === "string" && part.length > 0);
        const fullLabel = shown.value || propParts.join(" ") || undefined;
        const tooltipCopy = tipText.value || fullLabel || "";

        const body = h("span", { class: bodyClass, style: bodyStyle }, [
          renderLine("j3-node-chip-line--title", [
            glyphContent(10),
            h("strong", null, [titleContent]),
            " ",
            statusContent,
          ]),
          metaContent || timeContent ? " " : null,
          metaContent || timeContent
            ? renderLine("j3-node-chip-line--meta", [
                typeof metaContent === "string" && metaContent
                  ? h("span", { class: "j3-node-chip-meta-text" }, metaContent)
                  : metaContent || null,
                timeContent ? " " : null,
                timeContent ? h("small", null, [timeContent]) : null,
              ])
            : null,
          hasCounts ? " " : null,
          hasCounts ? renderLine("j3-node-chip-line--counts", countsContent) : null,
        ]);

        const hasCallerLabel = attrs["aria-label"] != null || attrs["aria-labelledby"] != null;
        return h(
          "button",
          {
            ref: el,
            type: "button",
            class: ["j3-node-chip", "j3-node-chip--compact"],
            "aria-label": hasCallerLabel ? undefined : fullLabel,
            "aria-pressed": String(Boolean(props.selected)),
            "data-j3-cmp": "J3NodeChip",
            "data-j3-selectable": String(selectable.value),
            onClick: () => emit("select"),
            onFocus: (event: FocusEvent) => {
              const target = event.target as HTMLElement | null;
              try {
                focused.value = Boolean(target?.matches(":focus-visible"));
              } catch {
                focused.value = false;
              }
            },
            onBlur: () => {
              focused.value = false;
            },
          },
          h(
            J3Tooltip,
            {
              text: tooltipCopy,
              open: focused.value,
              class: "j3-node-chip-tip",
              ...selectableProp,
            },
            { default: () => body },
          ),
        );
      }

      return h(
        "button",
        {
          ref: el,
          type: "button",
          class: "j3-node-chip",
          "aria-pressed": String(Boolean(props.selected)),
          "data-j3-cmp": "J3NodeChip",
          "data-j3-selectable": String(selectable.value),
          onClick: () => emit("select"),
        },
        h("span", { class: bodyClass, style: bodyStyle }, [
          glyphContent(14),
          h("span", { class: "j3-node-chip-copy" }, [
            h("strong", null, [titleContent]),
            metaContent ? h("small", null, [metaContent]) : null,
            hasCounts ? h("small", null, [countsContent]) : null,
          ]),
          h("span", { class: "j3-node-chip-state" }, [
            statusContent,
            timeContent ? h("small", null, [timeContent]) : null,
          ]),
        ]),
      );
    };
  },
});
</script>
