<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  navRailDefaults,
  type J3NavRailEvents,
  type J3NavRailItem,
  type J3NavRailMarkKind,
  type J3NavRailProps,
  type J3NavRailResolvedMode,
  type J3NavRailSlots,
  type J3NavRailValue,
} from "../metadata/nav-rail";
import { routeLink } from "../primitives/route-link";
import { readStorage, writeStorage } from "../primitives/storage";
import J3Icon from "./J3Icon.vue";

export type {
  J3NavRailEvents,
  J3NavRailItem,
  J3NavRailMarkKind,
  J3NavRailMode,
  J3NavRailProps,
  J3NavRailResolvedMode,
  J3NavRailSlots,
  J3NavRailValue,
  J3RouteLocation,
  J3StorageInput,
  J3StorageLike,
} from "../metadata/nav-rail";

interface ResolvedMark {
  kind: J3NavRailMarkKind;
  count: number;
  tip: string;
}

const WORKING_DOTS = [
  [3, 2.1],
  [7, 2.1],
  [7, 5.35],
  [7, 8.65],
  [7, 11.9],
  [3, 11.9],
  [3, 8.65],
  [3, 5.35],
] as const;

const props = withDefaults(defineProps<J3NavRailProps>(), navRailDefaults);
const emit = defineEmits<J3NavRailEvents>();
const slots = defineSlots<J3NavRailSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const navEl = useTemplateRef<HTMLElement>("navEl");
const stripEl = useTemplateRef<HTMLElement>("stripEl");
const instance = getCurrentInstance();
const reorderHintId = useId();

const own = ref<J3NavRailValue>();
const ownOrder = ref<J3NavRailValue[] | null>(null);
const liveMessage = ref("");
const draggingId = ref<J3NavRailValue | null>(null);
const propTick = ref(0);
onBeforeUpdate(() => {
  propTick.value += 1;
});

function isBound(): boolean {
  const raw = instance?.vnode.props;
  return !!raw && ("modelValue" in raw || "model-value" in raw);
}

function isOrderBound(): boolean {
  const raw = instance?.vnode.props;
  return !!raw && ("order" in raw);
}

const current = computed<J3NavRailValue | undefined>(() => {
  void propTick.value;
  return isBound() ? props.modelValue : own.value;
});

const viewportWidth = ref(1440);
const stripWidth = ref(0);
const canScrollStart = ref(false);
const canScrollEnd = ref(false);

let resizeObserver: ResizeObserver | null = null;
let suppressNextClick = false;
let suppressClickTimer: ReturnType<typeof setTimeout> | undefined;
let endDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;

function readViewportWidth(): void {
  if (typeof window !== "undefined") {
    viewportWidth.value = window.innerWidth;
  }
}

const resolvedMode = computed<J3NavRailResolvedMode>(() => {
  if (props.mode && props.mode !== "auto") {
    return props.mode;
  }
  const w = viewportWidth.value;
  if (w >= 1280) return "wide";
  if (w >= 900) return "tablet";
  if (w >= 600) return "fold";
  return "bottom";
});

const railWidth = computed(() => {
  if (resolvedMode.value === "wide") return 76;
  if (resolvedMode.value === "tablet") return 68;
  if (resolvedMode.value === "fold") return 60;
  return 0;
});

const iconSize = computed(() => {
  if (resolvedMode.value === "wide") return 22;
  if (resolvedMode.value === "fold") return 19;
  return 20;
});

const rawPrimaryItems = computed(() => props.items ?? []);
const utilityList = computed(() => props.utilityItems ?? []);

const activeOrderIds = computed<readonly J3NavRailValue[] | null>(() => {
  void propTick.value;
  if (isOrderBound() && Array.isArray(props.order)) {
    return props.order;
  }
  return ownOrder.value;
});

const primaryItems = computed<J3NavRailItem[]>(() => {
  const source = rawPrimaryItems.value;
  const saved = activeOrderIds.value;
  if (!saved || saved.length === 0) {
    return [...source];
  }
  const byId = new Map<J3NavRailValue, J3NavRailItem>();
  for (const item of source) {
    byId.set(item.id, item);
  }
  const ordered: J3NavRailItem[] = [];
  const seen = new Set<J3NavRailValue>();
  for (const id of saved) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      ordered.push(found);
      seen.add(id);
    }
  }
  for (const item of source) {
    if (!seen.has(item.id)) {
      ordered.push(item);
      seen.add(item.id);
    }
  }
  return ordered;
});

const allItems = computed(() => [...primaryItems.value, ...utilityList.value]);
const primaryIdSet = computed(() => new Set(primaryItems.value.map((item) => item.id)));
const hasSearch = computed(() => resolvedMode.value !== "bottom" && (props.searchShortcut ?? "").trim().length > 0);
const hasOverflow = computed(() => canScrollStart.value || canScrollEnd.value);
const bottomNavDataAttrs = { "data-j3-mode": "bottom", "data-j3-nav-height": "52" };
const startCueDataAttrs = { "data-j3-rail-cue": "start" };
const endCueDataAttrs = { "data-j3-rail-cue": "end" };
const railNavDataAttrs = computed(() => ({
  "data-j3-mode": resolvedMode.value,
  "data-j3-nav-width": String(railWidth.value),
}));

const visibleBottomSlots = computed(() => {
  const count = allItems.value.length;
  if (count <= 0) return 1;
  const available = stripWidth.value > 0 ? stripWidth.value : viewportWidth.value;
  const fit = Math.max(4, Math.floor(available / 68));
  return Math.min(count, fit);
});

function resolveMark(item: J3NavRailItem): ResolvedMark | null {
  if (typeof item.failed === "number" && item.failed > 0) {
    return {
      kind: "failed",
      count: item.failed,
      tip: item.markTooltip || item.badgeTooltip || `${item.failed} failed`,
    };
  }
  const needs =
    typeof item.needsYou === "number" && item.needsYou > 0
      ? item.needsYou
      : typeof item.badge === "number" && item.badge > 0
        ? item.badge
        : 0;
  if (needs > 0) {
    return {
      kind: "needs-you",
      count: needs,
      tip: item.markTooltip || item.badgeTooltip || `${needs} waiting`,
    };
  }
  if (item.working === true || (typeof item.working === "number" && item.working > 0)) {
    const count = typeof item.working === "number" ? item.working : 1;
    return {
      kind: "working",
      count,
      tip: item.markTooltip || item.badgeTooltip || (typeof item.working === "number" ? `${item.working} working` : "Working"),
    };
  }
  return null;
}

function markTip(item: J3NavRailItem): string | undefined {
  return resolveMark(item)?.tip;
}

function itemAriaLabel(item: J3NavRailItem): string {
  const tip = markTip(item);
  return tip ? `${item.label} · ${tip}` : item.label;
}

function isActive(item: J3NavRailItem): boolean {
  return current.value !== undefined && current.value === item.id;
}

function isPrimaryItem(item: J3NavRailItem): boolean {
  return primaryIdSet.value.has(item.id);
}

function resolveLink(item: J3NavRailItem) {
  if (item.disabled) return null;
  return routeLink(item.to, item.href);
}

function parseStoredOrder(raw: string | null): J3NavRailValue[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter((entry): entry is J3NavRailValue => typeof entry === "string" || typeof entry === "number");
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

function hydrateOrderFromStorage(): void {
  const stored = parseStoredOrder(readStorage(props.storage, props.storageKey));
  if (stored) {
    ownOrder.value = stored;
  }
}

function arraysEqual(a: readonly J3NavRailValue[], b: readonly J3NavRailValue[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function applyOrder(nextIds: J3NavRailValue[], persist: boolean): void {
  if (!isOrderBound()) {
    ownOrder.value = nextIds;
  }
  emit("update:order", nextIds);
  if (persist) {
    writeStorage(props.storage, props.storageKey, JSON.stringify(nextIds));
    emit("reorder", nextIds);
  }
}

function announce(message: string): void {
  liveMessage.value = "";
  nextTick(() => {
    liveMessage.value = message;
  });
}

function focusItemById(id: J3NavRailValue): void {
  const root = navEl.value;
  if (!root) return;
  const key = String(id);
  const buttons = root.querySelectorAll<HTMLElement>("[data-j3-rail-item]");
  for (const button of buttons) {
    if (button.dataset.j3RailItem === key) {
      button.focus();
      if (resolvedMode.value === "bottom") {
        button.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "auto" });
      }
      break;
    }
  }
}

function moveItemByIndex(fromIndex: number, toIndex: number): void {
  const list = primaryItems.value;
  if (fromIndex < 0 || fromIndex >= list.length) return;
  const clamped = Math.max(0, Math.min(list.length - 1, toIndex));
  const item = list[fromIndex]!;
  if (clamped === fromIndex) {
    announce(clamped === 0 ? `${item.label} is already first` : `${item.label} is already last`);
    return;
  }
  const ids = list.map((entry) => entry.id);
  const [moved] = ids.splice(fromIndex, 1);
  ids.splice(clamped, 0, moved!);
  applyOrder(ids, true);
  announce(`Moved ${item.label} to position ${clamped + 1} of ${ids.length}`);
  nextTick(() => {
    focusItemById(item.id);
    updateScrollMetrics();
  });
}

function onItemKeydown(item: J3NavRailItem, event: KeyboardEvent): void {
  if (!props.reorderable || !event.altKey || event.ctrlKey || event.metaKey || !isPrimaryItem(item)) return;
  const index = primaryItems.value.findIndex((entry) => entry.id === item.id);
  if (index < 0) return;
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    moveItemByIndex(index, index - 1);
  } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    moveItemByIndex(index, index + 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    moveItemByIndex(index, 0);
  } else if (event.key === "End") {
    event.preventDefault();
    moveItemByIndex(index, primaryItems.value.length - 1);
  }
}

function onItemPointerDown(item: J3NavRailItem, event: PointerEvent): void {
  if (!props.reorderable || !isPrimaryItem(item) || endDrag) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (primaryItems.value.length < 2) return;

  const node = event.currentTarget as HTMLElement | null;
  if (!node) return;
  const pointerId = event.pointerId;
  const isTouch = event.pointerType === "touch";
  const startX = event.clientX;
  const startY = event.clientY;
  const originIds = primaryItems.value.map((entry) => entry.id);
  let active = false;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  const engage = () => {
    if (active) return;
    active = true;
    draggingId.value = item.id;
    try {
      node.setPointerCapture?.(pointerId);
    } catch {
      // Ignore capture errors in synthetic test environments.
    }
    window.addEventListener("keydown", onEscape, true);
  };

  const reorderForPointer = (ev: PointerEvent) => {
    const root = navEl.value;
    if (!root) return;
    const cells = Array.from(root.querySelectorAll<HTMLElement>("[data-j3-rail-primary-item]"));
    if (cells.length < 2) return;
    const horizontal = resolvedMode.value === "bottom";
    const coord = horizontal ? ev.clientX : ev.clientY;
    let targetIndex = cells.length - 1;
    for (let i = 0; i < cells.length; i += 1) {
      const rect = cells[i]!.getBoundingClientRect();
      const mid = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      if (coord < mid) {
        targetIndex = i;
        break;
      }
    }
    const currentIds = primaryItems.value.map((entry) => entry.id);
    const curIndex = currentIds.indexOf(item.id);
    if (curIndex >= 0 && curIndex !== targetIndex) {
      const nextIds = [...currentIds];
      const [moved] = nextIds.splice(curIndex, 1);
      nextIds.splice(targetIndex, 0, moved!);
      applyOrder(nextIds, false);
    }
  };

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (!active) {
      if (isTouch) {
        if (Math.hypot(dx, dy) > 8) {
          endDrag?.("lost");
        }
        return;
      }
      const primaryDelta = resolvedMode.value === "bottom" ? Math.abs(dx) : Math.abs(dy);
      if (primaryDelta < 8) return;
      engage();
    }
    ev.preventDefault();
    reorderForPointer(ev);
  };

  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endDrag?.("commit");
  };

  const onCancel = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endDrag?.("cancel");
  };

  const onLostCapture = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) endDrag?.("lost");
  };

  const onEscape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endDrag?.("cancel");
  };

  endDrag = (reason) => {
    endDrag = undefined;
    clearTimeout(holdTimer);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    node.removeEventListener("lostpointercapture", onLostCapture);
    window.removeEventListener("keydown", onEscape, true);
    if (node.hasPointerCapture?.(pointerId)) {
      try {
        node.releasePointerCapture(pointerId);
      } catch {
        // Ignore release errors.
      }
    }
    const wasActive = active;
    active = false;
    draggingId.value = null;
    if (!wasActive) return;

    suppressNextClick = true;
    clearTimeout(suppressClickTimer);
    suppressClickTimer = setTimeout(() => {
      suppressNextClick = false;
    }, 0);

    const finalIds = primaryItems.value.map((entry) => entry.id);
    if (reason === "cancel") {
      if (!arraysEqual(finalIds, originIds)) {
        applyOrder(originIds, false);
      }
      announce("Reorder cancelled");
      return;
    }
    if (!arraysEqual(finalIds, originIds)) {
      applyOrder(finalIds, true);
      const pos = finalIds.indexOf(item.id);
      if (pos >= 0) {
        announce(`Moved ${item.label} to position ${pos + 1} of ${finalIds.length}`);
      }
      nextTick(updateScrollMetrics);
    }
  };

  if (isTouch) {
    holdTimer = setTimeout(engage, 350);
  }
  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  node.addEventListener("lostpointercapture", onLostCapture);
}

function activate(item: J3NavRailItem, event: MouseEvent): void {
  if (suppressNextClick) {
    suppressNextClick = false;
    event.preventDefault();
    return;
  }
  if (item.disabled) {
    event.preventDefault();
    return;
  }
  const link = resolveLink(item);
  if (link && (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0 || link.target === "_blank")) {
    return;
  }
  link?.onClick?.(event);
  if (!isBound()) {
    own.value = item.id;
  }
  emit("update:modelValue", item.id);
  emit("select", item);
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function syncWorkingClocks(): void {
  const root = navEl.value;
  if (!root || typeof root.getAnimations !== "function") return;
  for (const anim of root.getAnimations({ subtree: true })) {
    if ((anim as CSSAnimation).animationName === "j3-nav-rail-working") {
      try {
        anim.startTime = 0;
      } catch {
        // Ignore timeline errors in non-browser environments.
      }
    }
  }
}

function updateScrollMetrics(): void {
  const el = stripEl.value;
  if (!el) {
    stripWidth.value = 0;
    canScrollStart.value = false;
    canScrollEnd.value = false;
    return;
  }
  stripWidth.value = el.clientWidth;
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  canScrollStart.value = el.scrollLeft > 2;
  canScrollEnd.value = maxScroll - el.scrollLeft > 2;
}

function scrollStrip(direction: -1 | 1): void {
  const el = stripEl.value;
  if (!el) return;
  const visible = Math.max(1, visibleBottomSlots.value);
  const cellW = el.clientWidth / visible;
  const step = Math.max(cellW, Math.round(cellW * Math.max(1, visible - 1)));
  el.scrollBy({
    left: direction * step,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

async function scrollActiveIntoView(instant = false): Promise<void> {
  if (resolvedMode.value !== "bottom" || typeof document === "undefined") return;
  const align = () => {
    const el = stripEl.value;
    if (!el || current.value === undefined) return;
    const key = String(current.value);
    const tiles = el.querySelectorAll<HTMLElement>("[data-j3-rail-item]");
    for (const tile of tiles) {
      if (tile.dataset.j3RailItem === key) {
        tile.scrollIntoView({
          inline: "nearest",
          block: "nearest",
          behavior: instant || prefersReducedMotion() ? "auto" : "smooth",
        });
        break;
      }
    }
  };
  for (let pass = 0; pass < 3; pass += 1) {
    await nextTick();
    const prevSlots = visibleBottomSlots.value;
    const prevStart = canScrollStart.value;
    const prevEnd = canScrollEnd.value;
    updateScrollMetrics();
    if (
      visibleBottomSlots.value !== prevSlots ||
      canScrollStart.value !== prevStart ||
      canScrollEnd.value !== prevEnd
    ) {
      await nextTick();
    }
    const beforeAlignSlots = visibleBottomSlots.value;
    const beforeAlignStart = canScrollStart.value;
    const beforeAlignEnd = canScrollEnd.value;
    align();
    updateScrollMetrics();
    if (
      visibleBottomSlots.value === beforeAlignSlots &&
      canScrollStart.value === beforeAlignStart &&
      canScrollEnd.value === beforeAlignEnd
    ) {
      break;
    }
  }
}

function bindStripObserver(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (resolvedMode.value === "bottom" && stripEl.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(updateScrollMetrics);
    resizeObserver.observe(stripEl.value);
  }
}

watch(current, () => {
  scrollActiveIntoView(false);
});

watch(
  () => [allItems.value.map((i) => `${i.id}:${i.failed ?? 0}:${i.needsYou ?? 0}:${i.badge ?? 0}:${i.working ?? 0}`).join(","), resolvedMode.value],
  () => {
    nextTick(() => {
      updateScrollMetrics();
      syncWorkingClocks();
    });
  },
  { flush: "post" },
);

watch(viewportWidth, () => {
  if (resolvedMode.value === "bottom") {
    scrollActiveIntoView(true);
  } else {
    nextTick(updateScrollMetrics);
  }
});

watch(resolvedMode, (mode) => {
  if (mode === "bottom") {
    nextTick(() => {
      bindStripObserver();
      scrollActiveIntoView(true);
    });
  } else {
    resizeObserver?.disconnect();
    resizeObserver = null;
  }
});

onMounted(() => {
  readViewportWidth();
  hydrateOrderFromStorage();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", readViewportWidth, { passive: true });
  }
  if (resolvedMode.value === "bottom") {
    bindStripObserver();
    scrollActiveIntoView(true);
  }
  nextTick(syncWorkingClocks);
});

onBeforeUnmount(() => {
  endDrag?.("lost");
  clearTimeout(suppressClickTimer);
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", readViewportWidth);
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
});
</script>

<template>
  <nav
    v-if="resolvedMode === 'bottom'"
    ref="navEl"
    class="j3-nav-rail j3-nav-rail--bottom"
    :class="{ 'j3-nav-rail--overflow': hasOverflow, 'j3-nav-rail--reorderable': reorderable }"
    :style="{ '--j3-nav-rail-visible': String(visibleBottomSlots) }"
    data-j3-cmp="J3NavRail"
    v-bind="bottomNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div class="j3-nav-rail-bottom-bar">
      <button
        v-if="canScrollStart"
        type="button"
        class="j3-nav-rail-cue j3-nav-rail-cue--start"
        v-bind="startCueDataAttrs"
        aria-label="Scroll navigation left"
        @click="scrollStrip(-1)"
      >
        <J3Icon name="back" :size="14" class="j3-nav-rail-cue-icon" aria-hidden="true" />
      </button>

      <div
        ref="stripEl"
        class="j3-nav-rail-strip"
        @scroll.passive="updateScrollMetrics"
      >
        <div
          v-for="item in allItems"
          :key="item.id"
          class="j3-nav-rail-cell"
          :class="{
            'j3-nav-rail-cell--active': isActive(item),
            'j3-nav-rail-cell--dragging': draggingId === item.id,
          }"
          :data-j3-rail-primary-item="isPrimaryItem(item) ? String(item.id) : undefined"
        >
          <component
            :is="resolveLink(item) ? 'a' : 'button'"
            :type="resolveLink(item) ? undefined : 'button'"
            :href="resolveLink(item)?.href"
            :target="resolveLink(item)?.target"
            :rel="resolveLink(item)?.rel"
            :disabled="!resolveLink(item) && item.disabled ? true : undefined"
            :aria-disabled="item.disabled ? 'true' : undefined"
            class="j3-nav-rail-btn j3-nav-rail-btn--bottom"
            :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
            :data-j3-rail-item="String(item.id)"
            :aria-current="isActive(item) ? 'page' : undefined"
            :aria-label="itemAriaLabel(item)"
            :aria-describedby="reorderable && isPrimaryItem(item) ? reorderHintId : undefined"
            :title="markTip(item)"
            @click="activate(item, $event)"
            @keydown="onItemKeydown(item, $event)"
            @pointerdown="onItemPointerDown(item, $event)"
          >
            <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
            <span v-else class="j3-nav-rail-inner">
              <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
              <span class="j3-nav-rail-label">{{ item.label }}</span>
            </span>
          </component>
          <template v-if="resolveMark(item)">
            <span
              v-if="resolveMark(item)!.kind === 'failed'"
              class="j3-nav-rail-badge j3-nav-rail-badge--failed"
              data-j3-rail-mark="failed"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >{{ resolveMark(item)!.count }}</span>
            <span
              v-else-if="resolveMark(item)!.kind === 'needs-you'"
              class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
              data-j3-rail-mark="needs-you"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >{{ resolveMark(item)!.count }}</span>
            <span
              v-else
              class="j3-nav-rail-working"
              data-j3-rail-mark="working"
              :title="resolveMark(item)!.tip"
              aria-hidden="true"
            >
              <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
                <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
              </svg>
            </span>
          </template>
        </div>
      </div>

      <button
        v-if="canScrollEnd"
        type="button"
        class="j3-nav-rail-cue j3-nav-rail-cue--end"
        v-bind="endCueDataAttrs"
        aria-label="More navigation items to the right"
        @click="scrollStrip(1)"
      >
        <J3Icon name="forward" :size="14" class="j3-nav-rail-cue-icon" aria-hidden="true" />
      </button>
    </div>

    <span v-if="reorderable" :id="reorderHintId" class="j3-nav-rail-sr">Use Alt with arrow keys or drag to reorder</span>
    <span v-if="reorderable" class="j3-nav-rail-sr" role="status" aria-live="polite" aria-atomic="true">{{ liveMessage }}</span>
  </nav>

  <nav
    v-else
    ref="navEl"
    class="j3-nav-rail"
    :class="[`j3-nav-rail--${resolvedMode}`, { 'j3-nav-rail--reorderable': reorderable }]"
    :style="{ '--j3-nav-rail-w': `${railWidth}px` }"
    data-j3-cmp="J3NavRail"
    v-bind="railNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div v-if="hasSearch" class="j3-nav-rail-search">
      <button
        type="button"
        class="j3-nav-rail-btn j3-nav-rail-search-btn"
        data-j3-rail-search="true"
        :aria-label="`${searchLabel} (${searchShortcut})`"
        :title="`${searchLabel} (${searchShortcut})`"
        @click="emit('search')"
      >
        <span class="j3-nav-rail-inner">
          <J3Icon name="search" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
          <span class="j3-nav-rail-search-labels">
            <span class="j3-nav-rail-label j3-nav-rail-search-word">{{ searchLabel }}</span>
            <span class="j3-nav-rail-label j3-nav-rail-search-kbd" data-j3-rail-search-kbd="true" aria-hidden="true">{{ searchShortcut }}</span>
          </span>
        </span>
      </button>
    </div>

    <div class="j3-nav-rail-list">
      <div
        v-for="item in primaryItems"
        :key="item.id"
        class="j3-nav-rail-row"
        :class="{
          'j3-nav-rail-row--active': isActive(item),
          'j3-nav-rail-row--dragging': draggingId === item.id,
        }"
        :data-j3-rail-primary-item="String(item.id)"
      >
        <component
          :is="resolveLink(item) ? 'a' : 'button'"
          :type="resolveLink(item) ? undefined : 'button'"
          :href="resolveLink(item)?.href"
          :target="resolveLink(item)?.target"
          :rel="resolveLink(item)?.rel"
          :disabled="!resolveLink(item) && item.disabled ? true : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          class="j3-nav-rail-btn"
          :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
          :data-j3-rail-item="String(item.id)"
          :aria-current="isActive(item) ? 'page' : undefined"
          :aria-label="itemAriaLabel(item)"
          :aria-describedby="reorderable ? reorderHintId : undefined"
          :title="markTip(item)"
          @click="activate(item, $event)"
          @keydown="onItemKeydown(item, $event)"
          @pointerdown="onItemPointerDown(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <template v-if="resolveMark(item)">
          <span
            v-if="resolveMark(item)!.kind === 'failed'"
            class="j3-nav-rail-badge j3-nav-rail-badge--failed"
            data-j3-rail-mark="failed"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else-if="resolveMark(item)!.kind === 'needs-you'"
            class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
            data-j3-rail-mark="needs-you"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else
            class="j3-nav-rail-working"
            data-j3-rail-mark="working"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >
            <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
              <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
            </svg>
          </span>
        </template>
      </div>
    </div>

    <div v-if="utilityList.length > 0" class="j3-nav-rail-utilities">
      <div
        v-for="item in utilityList"
        :key="item.id"
        class="j3-nav-rail-row j3-nav-rail-row--util"
        :class="{ 'j3-nav-rail-row--active': isActive(item) }"
      >
        <component
          :is="resolveLink(item) ? 'a' : 'button'"
          :type="resolveLink(item) ? undefined : 'button'"
          :href="resolveLink(item)?.href"
          :target="resolveLink(item)?.target"
          :rel="resolveLink(item)?.rel"
          :disabled="!resolveLink(item) && item.disabled ? true : undefined"
          :aria-disabled="item.disabled ? 'true' : undefined"
          class="j3-nav-rail-btn"
          :class="{ 'j3-nav-rail-btn--active': isActive(item), 'j3-nav-rail-btn--disabled': item.disabled }"
          :data-j3-rail-item="String(item.id)"
          :aria-current="isActive(item) ? 'page' : undefined"
          :aria-label="itemAriaLabel(item)"
          :title="markTip(item)"
          @click="activate(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <template v-if="resolveMark(item)">
          <span
            v-if="resolveMark(item)!.kind === 'failed'"
            class="j3-nav-rail-badge j3-nav-rail-badge--failed"
            data-j3-rail-mark="failed"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else-if="resolveMark(item)!.kind === 'needs-you'"
            class="j3-nav-rail-badge j3-nav-rail-badge--needs-you"
            data-j3-rail-mark="needs-you"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >{{ resolveMark(item)!.count }}</span>
          <span
            v-else
            class="j3-nav-rail-working"
            data-j3-rail-mark="working"
            :title="resolveMark(item)!.tip"
            aria-hidden="true"
          >
            <svg class="j3-nav-rail-working-dots" viewBox="0 0 10 14" width="9" height="12" aria-hidden="true" focusable="false">
              <circle v-for="([cx, cy], idx) in WORKING_DOTS" :key="idx" class="j3-nav-rail-working-dot" :cx="cx" :cy="cy" r="1.35" />
            </svg>
          </span>
        </template>
      </div>
    </div>

    <span v-if="reorderable" :id="reorderHintId" class="j3-nav-rail-sr">Use Alt with arrow keys or drag to reorder</span>
    <span v-if="reorderable" class="j3-nav-rail-sr" role="status" aria-live="polite" aria-atomic="true">{{ liveMessage }}</span>
  </nav>
</template>
