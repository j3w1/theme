<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  navRailDefaults,
  type J3NavRailEvents,
  type J3NavRailItem,
  type J3NavRailProps,
  type J3NavRailResolvedMode,
  type J3NavRailSlots,
  type J3NavRailValue,
} from "../metadata/nav-rail";
import { routeLink } from "../primitives/route-link";
import J3Icon from "./J3Icon.vue";

export type {
  J3NavRailEvents,
  J3NavRailItem,
  J3NavRailMode,
  J3NavRailProps,
  J3NavRailResolvedMode,
  J3NavRailSlots,
  J3NavRailValue,
  J3RouteLocation,
} from "../metadata/nav-rail";

const props = withDefaults(defineProps<J3NavRailProps>(), navRailDefaults);
const emit = defineEmits<J3NavRailEvents>();
const slots = defineSlots<J3NavRailSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const barEl = useTemplateRef<HTMLElement>("barEl");
const stripEl = useTemplateRef<HTMLElement>("stripEl");
const instance = getCurrentInstance();

const own = ref<J3NavRailValue>();
const propTick = ref(0);
onBeforeUpdate(() => {
  propTick.value += 1;
});

function isBound(): boolean {
  const raw = instance?.vnode.props;
  return !!raw && ("modelValue" in raw || "model-value" in raw);
}

const current = computed<J3NavRailValue | undefined>(() => {
  void propTick.value;
  return isBound() ? props.modelValue : own.value;
});

const viewportWidth = ref(1440);
const barWidth = ref(0);
const stripWidth = ref(0);
const savedScrollLeft = ref(0);
const canScrollStart = ref(false);
const canScrollEnd = ref(false);

let resizeObserver: ResizeObserver | null = null;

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

const primaryItems = computed(() => props.items ?? []);
const utilityList = computed(() => props.utilityItems ?? []);
const allItems = computed(() => [...primaryItems.value, ...utilityList.value]);
const hasBottomOverflow = computed(() => {
  const count = allItems.value.length;
  const fullW = barWidth.value > 0 ? barWidth.value : viewportWidth.value;
  const fitFull = Math.max(4, Math.floor(fullW / 68));
  return count > fitFull;
});
const hasOverflow = computed(() => hasBottomOverflow.value || canScrollStart.value || canScrollEnd.value);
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
  const fullW = barWidth.value > 0 ? barWidth.value : viewportWidth.value;
  const available = stripWidth.value > 0 ? stripWidth.value : (hasBottomOverflow.value ? Math.max(0, fullW - 56) : fullW);
  const fit = Math.max(4, Math.floor(available / 68));
  return Math.min(count, fit);
});

function badgeText(item: J3NavRailItem): string | undefined {
  if (!item.badge || item.badge <= 0) return undefined;
  return item.badgeTooltip || `${item.badge} waiting`;
}

function itemAriaLabel(item: J3NavRailItem): string {
  const tip = badgeText(item);
  return tip ? `${item.label} · ${tip}` : item.label;
}

function isActive(item: J3NavRailItem): boolean {
  return current.value !== undefined && current.value === item.id;
}

function resolveLink(item: J3NavRailItem) {
  if (item.disabled) return null;
  return routeLink(item.to, item.href);
}

function activate(item: J3NavRailItem, event: MouseEvent): void {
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

function updateScrollMetrics(): void {
  barWidth.value = barEl.value?.clientWidth || viewportWidth.value;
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

function onStripScroll(): void {
  if (stripEl.value) {
    savedScrollLeft.value = stripEl.value.scrollLeft;
  }
  updateScrollMetrics();
}

function scrollStrip(direction: -1 | 1): void {
  const el = stripEl.value;
  if (!el) return;
  const slots = Math.max(1, visibleBottomSlots.value);
  const cellW = el.clientWidth / slots;
  const step = Math.max(cellW, Math.round(cellW * Math.max(1, slots - 1)));
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  const target = Math.max(0, Math.min(maxScroll, el.scrollLeft + direction * step));
  el.scrollTo({
    left: target,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
}

async function ensureActiveVisible(instant = false): Promise<void> {
  if (resolvedMode.value !== "bottom" || typeof document === "undefined") return;
  await nextTick();
  const el = stripEl.value;
  if (!el) return;
  const prevSlots = visibleBottomSlots.value;
  const prevOverflow = hasBottomOverflow.value;
  updateScrollMetrics();
  if (visibleBottomSlots.value !== prevSlots || hasBottomOverflow.value !== prevOverflow) {
    await nextTick();
    updateScrollMetrics();
  }
  if (current.value === undefined) return;
  const key = String(current.value);
  const tiles = el.querySelectorAll<HTMLElement>("[data-j3-rail-item]");
  let activeCell: HTMLElement | null = null;
  for (const tile of tiles) {
    if (tile.dataset.j3RailItem === key) {
      activeCell = tile.closest<HTMLElement>(".j3-nav-rail-cell") ?? tile;
      break;
    }
  }
  if (!activeCell) return;
  const stripRect = el.getBoundingClientRect();
  const cellRect = activeCell.getBoundingClientRect();
  const leftDelta = cellRect.left - stripRect.left;
  const rightDelta = cellRect.right - stripRect.right;
  if (leftDelta >= -0.5 && rightDelta <= 0.5) {
    return;
  }
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  const delta = leftDelta < -0.5 ? leftDelta : rightDelta;
  const target = Math.max(0, Math.min(maxScroll, el.scrollLeft + delta));
  if (Math.abs(target - el.scrollLeft) < 0.5) return;
  if (instant || prefersReducedMotion()) {
    el.scrollLeft = target;
    savedScrollLeft.value = target;
    updateScrollMetrics();
  } else {
    el.scrollTo({ left: target, behavior: "smooth" });
  }
}

function restoreBottomPosition(): void {
  const el = stripEl.value;
  if (!el) return;
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  el.scrollLeft = Math.max(0, Math.min(maxScroll, savedScrollLeft.value));
  updateScrollMetrics();
}

function bindStripObserver(): void {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (resolvedMode.value === "bottom" && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(updateScrollMetrics);
    if (barEl.value) resizeObserver.observe(barEl.value);
    if (stripEl.value) resizeObserver.observe(stripEl.value);
  }
}

watch(current, () => {
  ensureActiveVisible(false);
});

watch(
  () => allItems.value.length,
  () => {
    nextTick(updateScrollMetrics);
  },
);

watch(viewportWidth, () => {
  if (resolvedMode.value === "bottom") {
    nextTick(() => {
      updateScrollMetrics();
      ensureActiveVisible(true);
    });
  } else {
    nextTick(updateScrollMetrics);
  }
});

watch(resolvedMode, (mode) => {
  if (mode === "bottom") {
    nextTick(async () => {
      bindStripObserver();
      updateScrollMetrics();
      await nextTick();
      restoreBottomPosition();
      await ensureActiveVisible(true);
    });
  } else {
    resizeObserver?.disconnect();
    resizeObserver = null;
  }
});

onMounted(() => {
  readViewportWidth();
  if (typeof window !== "undefined") {
    window.addEventListener("resize", readViewportWidth, { passive: true });
  }
  if (resolvedMode.value === "bottom") {
    nextTick(async () => {
      bindStripObserver();
      updateScrollMetrics();
      await nextTick();
      restoreBottomPosition();
      await ensureActiveVisible(true);
    });
  }
});

onBeforeUnmount(() => {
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
    class="j3-nav-rail j3-nav-rail--bottom"
    :class="{ 'j3-nav-rail--overflow': hasOverflow }"
    :style="{ '--j3-nav-rail-visible': String(visibleBottomSlots) }"
    data-j3-cmp="J3NavRail"
    v-bind="bottomNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div ref="barEl" class="j3-nav-rail-bottom-bar">
      <div v-if="hasBottomOverflow" class="j3-nav-rail-cue-slot j3-nav-rail-cue-slot--start">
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
      </div>

      <div
        ref="stripEl"
        class="j3-nav-rail-strip"
        @scroll.passive="onStripScroll"
      >
        <div
          v-for="item in allItems"
          :key="item.id"
          class="j3-nav-rail-cell"
          :class="{ 'j3-nav-rail-cell--active': isActive(item) }"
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
            :title="badgeText(item)"
            @click="activate(item, $event)"
          >
            <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
            <span v-else class="j3-nav-rail-inner">
              <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
              <span class="j3-nav-rail-label">{{ item.label }}</span>
            </span>
          </component>
          <span
            v-if="item.badge && item.badge > 0"
            class="j3-nav-rail-badge"
            :title="badgeText(item)"
            aria-hidden="true"
          >
            {{ item.badge }}
          </span>
        </div>
      </div>

      <div v-if="hasBottomOverflow" class="j3-nav-rail-cue-slot j3-nav-rail-cue-slot--end">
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
    </div>
  </nav>

  <nav
    v-else
    class="j3-nav-rail"
    :class="`j3-nav-rail--${resolvedMode}`"
    :style="{ '--j3-nav-rail-w': `${railWidth}px` }"
    data-j3-cmp="J3NavRail"
    v-bind="railNavDataAttrs"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <div class="j3-nav-rail-list">
      <div
        v-for="item in primaryItems"
        :key="item.id"
        class="j3-nav-rail-row"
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
          :title="badgeText(item)"
          @click="activate(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <span
          v-if="item.badge && item.badge > 0"
          class="j3-nav-rail-badge"
          :title="badgeText(item)"
          aria-hidden="true"
        >
          {{ item.badge }}
        </span>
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
          :title="badgeText(item)"
          @click="activate(item, $event)"
        >
          <slot v-if="slots.item" name="item" :item="item" :active="isActive(item)" :mode="resolvedMode" />
          <span v-else class="j3-nav-rail-inner">
            <J3Icon :name="item.icon" :size="iconSize" class="j3-nav-rail-icon" aria-hidden="true" />
            <span class="j3-nav-rail-label">{{ item.label }}</span>
          </span>
        </component>
        <span
          v-if="item.badge && item.badge > 0"
          class="j3-nav-rail-badge"
          :title="badgeText(item)"
          aria-hidden="true"
        >
          {{ item.badge }}
        </span>
      </div>
    </div>
  </nav>
</template>
