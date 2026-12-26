<script setup lang="ts">
import { computed, inject, onMounted, useTemplateRef } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { SCROLL, scrollAreaDefaults, type J3ScrollAreaProps } from "../metadata/scroll-area";
import { useHeldFocus } from "../primitives/held-focus";
import { useScrollMemory } from "../primitives/memory";
import { embeddedScroll, useScrollBar } from "../primitives/scroll-bar";
import { useAreaKey } from "../primitives/scroll-keys";
import ScrollGutters from "./ScrollGutters.vue";

export type { J3ScrollAreaProps } from "../metadata/scroll-area";

const props = withDefaults(defineProps<J3ScrollAreaProps>(), scrollAreaDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const config = useJ3Config();
const embedded = inject<boolean | "resize">(embeddedScroll, false);
const view = useTemplateRef<HTMLDivElement>("view");
const content = useTemplateRef<HTMLDivElement>("content");

const bar = useScrollBar({
  view,
  horizontal: () => props.horizontal,
  both: () => props.both,
  reduce: () => config.value.motion === "reduce",
  observe: () => [content.value],
  deferResize: Boolean(embedded),
  keepHidden: true,
  measured: () => reserve(),
});
const { tracks, small, inside } = bar;
const { held, hold, release } = useHeldFocus();

// Only a scrollKey makes an area remember its position, so the key never
// depends on which other areas are mounted. A later area with a key another
// mounted area holds waits, remembering nothing, and takes the key when that
// area releases it (unmounts or changes its scrollKey).
const key = useAreaKey(() => (props.restore ? props.scrollKey ?? "" : ""), () => memory.reread(), undefined, () => memory.close());
const memory = useScrollMemory(key, computed(() => (props.restore ? view.value : null)), undefined, bar.hush, () => props.refreshing);

// On touch the indicator overlays the content, so vertical content that
// scrolls keeps room for it when its own end padding is narrower.
let coarse: MediaQueryList | null = null;
function reserve() {
  const c = content.value;
  if (!c) return;
  const need = !props.horizontal && !props.both && !!coarse?.matches && bar.main.total - bar.main.size > 1;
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

function toTop(behavior?: "instant" | "smooth") {
  bar.toTop(behavior);
  memory.jumped();
}

defineExpose({ view, measure: bar.measure, toTop, restored: memory.restored, hush: bar.hush });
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
      :tabindex="embedded === true ? -1 : tracks.length || held ? 0 : undefined"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      @focus="hold"
      @blur="release"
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
