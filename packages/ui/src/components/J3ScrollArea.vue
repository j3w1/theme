<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { SCROLL, scrollAreaDefaults, type J3ScrollAreaProps } from "../metadata/scroll-area";
import { useScrollMemory } from "../primitives/memory";
import { useScrollBar } from "../primitives/scroll-bar";
import { useAreaKey } from "../primitives/scroll-keys";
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

// Restore needs a stable key: scrollKey, else the label, plus the area's order
// among the mounted areas with that name, in document order. The registry keeps
// stored positions following the areas when orders change; unnamed areas do not
// restore.
const area = useAreaKey(() => (props.restore ? props.scrollKey || props.label || "" : ""), () => view.value, () => view.value?.parentElement, {
  keep: () => memory.keep(),
  reread: () => memory.reread(),
});
const memory = useScrollMemory(area.key, computed(() => (props.restore ? view.value : null)), undefined, {
  onApply: bar.hush,
  manual: true,
});
function onScroll() {
  bar.onScroll();
  area.recheck();
}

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
      @scroll.passive="onScroll"
      @scrollend="bar.settle"
      @wheel.passive="bar.edgeWheel"
      @touchstart.passive="bar.touchStart"
    >
      <div ref="content" class="j3-scroll-area-content"><slot /></div>
    </div>
    <ScrollGutters :bar="bar" />
  </div>
</template>
