<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import { useJ3Config } from "../config";
import { useScrollBar } from "../primitives/scroll-bar";
import ScrollGutters from "./ScrollGutters.vue";

// Internal: the j3w1 bar v-j3-scroll draws over an element that scrolls itself.
// The host is the element's next sibling, absolutely placed over its padding box,
// so nothing is wrapped and nothing in the layout moves.
const props = defineProps<{ target: HTMLElement; host: HTMLElement }>();
const config = useJ3Config();
const view = shallowRef<HTMLElement | null>(props.target);
const axes = ref({ x: false, y: true });

// Layout snaps to 1/64 px and a style value keeps three decimals, so each
// offset is kept here and written half a unit up, which floors to the exact unit.
const offset = { top: 0, left: 0 };
const px = (value: number) => value + 1 / 128 + "px";
function place() {
  const { target: el, host } = props;
  const style = getComputedStyle(el);
  const x = /(auto|scroll)/.test(style.overflowX);
  const y = /(auto|scroll)/.test(style.overflowY);
  if (x !== axes.value.x || y !== axes.value.y) axes.value = { x, y };
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map((side) => parseFloat(style.getPropertyValue(`border-${side}-width`)) || 0);
  const at = el.getBoundingClientRect();
  const from = host.getBoundingClientRect();
  const unit = (value: number) => Math.round(value * 64) / 64;
  offset.top += unit(at.top + top - from.top);
  offset.left += unit(at.left + left - from.left);
  host.style.top = px(offset.top);
  host.style.left = px(offset.left);
  host.style.width = px(unit(at.width - left - right));
  host.style.height = px(unit(at.height - top - bottom));
}

const bar = useScrollBar({
  view,
  horizontal: () => axes.value.x && !axes.value.y,
  both: () => axes.value.x && axes.value.y,
  reduce: () => config.value.motion === "reduce" || !!props.target.closest('[data-j3-motion="reduce"]'),
  observe: () => [...props.target.children],
  measured: place,
});

// New children re-measure the bar when they change size.
const children = typeof MutationObserver === "function"
  ? new MutationObserver(() => { for (const child of props.target.children) bar.observe(child); bar.measure(); })
  : null;
const enter = (event: PointerEvent) => {
  if (event.pointerType === "touch") return;
  bar.inside.value = true;
  bar.measure();
};
const leave = (event: PointerEvent) => {
  const to = event.relatedTarget as Node | null;
  if (to && (props.target.contains(to) || props.host.contains(to))) return;
  bar.leave(event);
};
const listeners = [
  ["scroll", bar.onScroll, { passive: true }],
  ["scrollend", bar.settle, undefined],
  ["wheel", bar.edgeWheel, { passive: true }],
  ["touchstart", bar.touchStart, { passive: true }],
  ["pointerdown", bar.notePointer, { capture: true }],
  ["focusin", bar.focusIn, undefined],
  ["focusout", bar.focusOut, undefined],
  ["pointerenter", enter, undefined],
  ["pointerleave", leave, undefined],
] as const;

onMounted(() => {
  for (const [type, handler, options] of listeners) props.target.addEventListener(type, handler as EventListener, options);
  props.host.addEventListener("pointerenter", enter);
  props.host.addEventListener("pointerleave", leave);
  children?.observe(props.target, { childList: true });
});
onBeforeUnmount(() => {
  for (const [type, handler, options] of listeners) {
    props.target.removeEventListener(type, handler as EventListener, { capture: !!(options && "capture" in options) });
  }
  props.host.removeEventListener("pointerenter", enter);
  props.host.removeEventListener("pointerleave", leave);
  children?.disconnect();
});
</script>

<template>
  <ScrollGutters :bar="bar" />
</template>
