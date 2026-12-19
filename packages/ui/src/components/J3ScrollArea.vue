<script lang="ts">
// Orders held by mounted areas, per scrollKey or label.
const holders = new Map<string, Set<number>>();
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { SCROLL, scrollAreaDefaults, type J3ScrollAreaProps } from "../metadata/scroll-area";
import { useScrollMemory } from "../primitives/memory";
import { useScrollBar } from "../primitives/scroll-bar";
import ScrollGutters from "./ScrollGutters.vue";

export type { J3ScrollAreaProps } from "../metadata/scroll-area";

const props = withDefaults(defineProps<J3ScrollAreaProps>(), scrollAreaDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const config = useJ3Config();
const view = useTemplateRef<HTMLDivElement>("view");
const content = useTemplateRef<HTMLDivElement>("content");

const bar = useScrollBar({
  view,
  horizontal: () => props.horizontal,
  both: () => props.both,
  reduce: () => config.value.motion === "reduce",
  observe: () => [content.value],
  measured: () => reserve(),
});
const { tracks, small, inside } = bar;

// Restore needs a stable key: scrollKey, else the label, plus the lowest order
// no mounted area with that name holds. Two mounted areas never share a key;
// areas present at load take their orders in mount (document) order, so they
// find their positions again after a reload. Unnamed areas do not restore.
const name = () => props.scrollKey || props.label || "";
const held = shallowRef<{ name: string; order: number } | null>(null);
function memoryKey() {
  if (!held.value && name()) {
    const taken = holders.get(name()) ?? new Set<number>();
    let order = 0;
    while (taken.has(order)) order++;
    taken.add(order);
    holders.set(name(), taken);
    held.value = { name: name(), order };
  }
  return held.value ? `${held.value.name}#${held.value.order}` : "";
}
useScrollMemory(memoryKey, computed(() => (props.restore && held.value ? view.value : null)), undefined, bar.hush);
onBeforeUnmount(() => {
  if (held.value) holders.get(held.value.name)?.delete(held.value.order);
  held.value = null;
});

// On touch the indicator overlays the content, so vertical content that
// scrolls keeps room for it when its own end padding is narrower.
let coarse: MediaQueryList | null = null;
function reserve() {
  const c = content.value;
  if (!c || props.horizontal || props.both) return;
  const need = !!coarse?.matches && bar.main.total - bar.main.size > 1;
  if (need && c.dataset.reserved == null) {
    if ((parseFloat(getComputedStyle(c).paddingInlineEnd) || 0) < SCROLL.touchReserve) {
      c.style.paddingInlineEnd = SCROLL.touchReserve + "px";
      c.dataset.reserved = "";
    }
  } else if (!need && c.dataset.reserved != null) {
    c.style.paddingInlineEnd = "";
    delete c.dataset.reserved;
  }
}

onMounted(() => {
  coarse = window.matchMedia?.("(pointer: coarse) and (not (forced-colors: active))") ?? null;
  reserve();
});

defineExpose({ view, measure: bar.measure, toTop: bar.toTop });
</script>

<template>
  <div
    :class="['j3-scroll-area', {
      'j3-scroll-area--horizontal': horizontal,
      'j3-scroll-area--both': both && !horizontal,
      'j3-scroll-area--small': small,
    }]"
    data-j3-cmp="J3ScrollArea"
    :data-j3-selectable="String(selectable)"
    @pointerdown.capture="bar.notePointer"
    @pointerenter="inside = $event.pointerType !== 'touch'"
    @pointerleave="bar.leave"
    @focusin="bar.focusIn"
    @focusout="bar.focusOut"
  >
    <div
      ref="view"
      class="j3-scroll-area-viewport"
      :tabindex="tracks.length ? 0 : undefined"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      @scroll.passive="bar.onScroll"
      @scrollend="bar.settle"
      @wheel.passive="bar.edgeWheel"
      @touchstart.passive="bar.touchStart"
    >
      <div ref="content" class="j3-scroll-area-content"><slot /></div>
    </div>
    <ScrollGutters :bar="bar" />
  </div>
</template>
