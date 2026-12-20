<script setup lang="ts">
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useAttrs,
  useTemplateRef,
  watch,
  type Component,
} from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  tabsDefaults,
  type J3TabsEvents,
  type J3TabsItem,
  type J3TabsOption,
  type J3TabsProps,
  type J3TabsSlots,
} from "../metadata/tabs";
import { optionDisabled, optionText, optionValue, useChoiceFocus } from "../primitives/options";
import { embeddedScroll } from "../primitives/scroll-bar";
import J3Icon from "./J3Icon.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type { J3TabsEvents, J3TabsItem, J3TabsOption, J3TabsProps, J3TabsSlots } from "../metadata/tabs";

defineOptions({ name: "J3Tabs", inheritAttrs: false });
const props = withDefaults(defineProps<J3TabsProps>(), tabsDefaults);
const emit = defineEmits<J3TabsEvents>();
defineSlots<J3TabsSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const config = useJ3Config();
const attrs = useAttrs();
const appContext = getCurrentInstance()?.appContext;
// The scroll viewport is embedded: the active tab is the single tab stop, never the viewport.
provide(embeddedScroll, true);

const area = useTemplateRef<InstanceType<typeof J3ScrollArea>>("area");
const list = ref<HTMLElement>();

const items = computed(() => props.items ?? []);
const asOption = (item: J3TabsItem): J3TabsOption | undefined =>
  typeof item === "object" && item !== null ? item : undefined;
const isOff = (item: J3TabsItem): boolean => Boolean(props.disabled || optionDisabled(item));
const isActive = (item: J3TabsItem): boolean => optionValue(item) === props.modelValue;
const iconOf = (item: J3TabsItem): string | undefined => asOption(item)?.icon;
const platformOf = (item: J3TabsItem): string | undefined => asOption(item)?.platform;
const countOf = (item: J3TabsItem): number | undefined => {
  const count = asOption(item)?.count;
  return count != null ? count : undefined;
};

// Resolve J3PlatformMark dynamically from app registration so single-import J3Tabs bundles stay free of brand artwork.
const platformMarkComponent = computed<Component | null>(() => {
  const registered = appContext?.components?.J3PlatformMark;
  return (registered as Component | undefined) ?? null;
});

function formatCount(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  return new Intl.NumberFormat(config.value.locale, { maximumFractionDigits: 15 })
    .format(value || 0)
    .replace(/^-(?=0(?:\.0+)?$)/, "")
    .replace(/^-/, "\u2212");
}

const rootAttrs = computed(() => {
  const { "aria-label": _ariaLabel, "aria-labelledby": _ariaLabelledby, ...rest } = attrs;
  void _ariaLabel;
  void _ariaLabelledby;
  return rest;
});
const tablistAriaLabel = computed(() =>
  props.label || (typeof attrs["aria-label"] === "string" && attrs["aria-label"] ? attrs["aria-label"] : undefined),
);
const tablistAriaLabelledby = computed(() =>
  typeof attrs["aria-labelledby"] === "string" && attrs["aria-labelledby"] ? attrs["aria-labelledby"] : undefined,
);
const scrollLabel = computed(() => tablistAriaLabel.value || "Tabs");

function choose(item: J3TabsItem): void {
  if (isOff(item)) return;
  emit("update:modelValue", optionValue(item));
  emit("select", item);
}

const { focused, stop, onKeydown } = useChoiceFocus(list, items, isOff, () => props.modelValue, choose);

// v1.38 sliding 2 px underline: placed without motion on first paint and resize, then slides on selection changes
// (transform + width, 140 ms ease-out; instant under reduced motion). Before mount (SSR) CSS draws a static fallback.
const ink = ref<{ x: number; w: number } | null>(null);
const inkReady = ref(false);
const hasInk = ref(false);
let observer: ResizeObserver | undefined;
const observedTabs = new Set<Element>();
let readyFrame: number | undefined;
let unmounted = false;

const inkStyle = computed(() =>
  ink.value
    ? { opacity: "1", width: `${ink.value.w}px`, transform: `translateX(${ink.value.x}px)` }
    : { opacity: "0", width: "0px" },
);

// Keep the active tab in view inside an overflowing horizontal strip with 24 px edge-fade clearance.
function reveal(): void {
  const strip = area.value?.view;
  const tab = list.value?.querySelector<HTMLElement>(':scope > [aria-selected="true"]');
  if (!strip || !tab || strip.scrollWidth <= strip.clientWidth) return;
  const a = tab.getBoundingClientRect();
  const b = strip.getBoundingClientRect();
  const room = Math.min(24, (b.width - a.width) / 2);
  if (a.left < b.left + room) strip.scrollLeft -= b.left + room - a.left;
  else if (a.right > b.right - room) strip.scrollLeft += a.right - (b.right - room);
}

function slide(): void {
  const tab = list.value?.querySelector<HTMLElement>(':scope > [aria-selected="true"]');
  if (!tab) {
    ink.value = null;
    return;
  }
  const x = tab.offsetLeft;
  const w = tab.offsetWidth;
  if (!ink.value || ink.value.x !== x || ink.value.w !== w) {
    ink.value = { x, w };
  }
}

function settle(): void {
  const wasReady = inkReady.value;
  hasInk.value = true;
  inkReady.value = false;
  slide();
  if (readyFrame !== undefined) cancelAnimationFrame(readyFrame);
  readyFrame = requestAnimationFrame(() => {
    readyFrame = undefined;
    if (!unmounted) inkReady.value = wasReady || true;
  });
}

function syncObservedTabs(): void {
  if (!observer || !list.value) return;
  const current = new Set<Element>(list.value.querySelectorAll(':scope > [role="tab"]'));
  for (const el of observedTabs) {
    if (!current.has(el)) {
      observer.unobserve(el);
      observedTabs.delete(el);
    }
  }
  for (const el of current) {
    if (!observedTabs.has(el)) {
      observer.observe(el);
      observedTabs.add(el);
    }
  }
}

onMounted(() => {
  reveal();
  settle();
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(entries => {
      reveal();
      const containerResized = entries.some(
        entry => entry.target === list.value || entry.target === area.value?.view,
      );
      if (containerResized) settle();
      else slide();
    });
    if (list.value) observer.observe(list.value);
    if (area.value?.view) observer.observe(area.value.view);
    syncObservedTabs();
  }
  void document.fonts?.ready.then(() => {
    if (!unmounted) {
      reveal();
      settle();
    }
  });
});

onUpdated(() => {
  syncObservedTabs();
  reveal();
  slide();
});

onBeforeUnmount(() => {
  unmounted = true;
  observer?.disconnect();
  observedTabs.clear();
  if (readyFrame !== undefined) cancelAnimationFrame(readyFrame);
});

const itemsSignature = computed(() =>
  items.value
    .map(
      item =>
        `${optionValue(item)}:${optionText(item)}:${iconOf(item) ?? ""}:${platformOf(item) ?? ""}:${countOf(item) ?? ""}:${isOff(item) ? 1 : 0}`,
    )
    .join("|"),
);

watch(
  () => [props.modelValue, itemsSignature.value],
  () => {
    void nextTick(() => {
      reveal();
      slide();
    });
  },
  { flush: "post" },
);
</script>

<template>
  <J3ScrollArea
    ref="area"
    v-bind="rootAttrs"
    class="j3-tabs"
    :label="scrollLabel"
    horizontal
    :selectable="selectable"
    data-j3-cmp="J3Tabs"
  >
    <div
      ref="list"
      :class="['j3-tabs-list', { 'j3-tabs-list--ink': hasInk }]"
      role="tablist"
      :aria-label="tablistAriaLabelledby ? undefined : tablistAriaLabel"
      :aria-labelledby="tablistAriaLabelledby"
    >
      <button
        v-for="item in items"
        :key="optionValue(item)"
        type="button"
        class="j3-tabs-tab"
        role="tab"
        :aria-selected="isActive(item) ? 'true' : 'false'"
        :disabled="isOff(item)"
        :tabindex="item === stop ? 0 : -1"
        @focus="focused = optionValue(item)"
        @blur="focused = undefined"
        @click="choose(item)"
        @keydown="onKeydown($event, item)"
      >
        <slot name="item" :item="item" :active="isActive(item)">
          <component :is="platformMarkComponent" v-if="platformOf(item) && platformMarkComponent" :platform="platformOf(item)" />
          <J3Icon v-else-if="platformOf(item)" :name="platformOf(item)!" :size="16" brand />
          <J3Icon v-if="iconOf(item)" :name="iconOf(item)!" :size="14" />
          {{ optionText(item) }}
        </slot>
        <small v-if="countOf(item) !== undefined" class="j3-tabs-count">{{ formatCount(countOf(item)!) }}</small>
      </button>
      <span
        :class="['j3-tabs-ink', { 'j3-tabs-ink--ready': inkReady }]"
        aria-hidden="true"
        :style="inkStyle"
      ></span>
    </div>
  </J3ScrollArea>
</template>
