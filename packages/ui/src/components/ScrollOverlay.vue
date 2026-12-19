<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useJ3Config } from "../config";
import { useScrollBar } from "../primitives/scroll-bar";
import ScrollGutters from "./ScrollGutters.vue";

// Internal: the j3w1 bar v-j3-scroll draws over an element that scrolls itself.
// The host is the element's next sibling, absolutely placed over its padding box,
// so nothing is wrapped and nothing in the layout moves. It is placed again after
// every Vue update of its element (a keyed move or a sibling inserted above), before
// it shows and on every frame while it is shown. While hidden its gutters take no
// pointer events, so a host that an outside layout change left behind is inert.
const props = defineProps<{ target: HTMLElement; host: HTMLElement }>();
const config = useJ3Config();
const view = shallowRef<HTMLElement | null>(props.target);
const axes = ref({ x: false, y: false });
const scrolling = /(auto|scroll)/;
const clipping = /(auto|scroll|hidden|clip)/;
// An ancestor that is the containing block of an absolutely placed host.
const holds = (s: CSSStyleDeclaration) =>
  s.position !== "static" || s.transform !== "none" || s.filter !== "none" || /paint|layout|strict|content/.test(s.contain);

// Layout snaps to 1/64 px and a style value keeps three decimals, so each
// offset is kept here and written half a unit up, which floors to the exact unit.
const offset = { top: 0, left: 0 };
const unit = (value: number) => Math.round(value * 64) / 64;
const px = (value: number) => value + 1 / 128 + "px";

function place() {
  const { target: el, host } = props;
  if (!el.isConnected) return;
  // A keyed move takes only the element; bring the host back beside it.
  if (el.nextElementSibling !== host) el.after(host);
  const style = getComputedStyle(el);
  const x = scrolling.test(style.overflowX);
  const y = scrolling.test(style.overflowY);
  if (x !== axes.value.x || y !== axes.value.y) axes.value = { x, y };
  el.classList.toggle("j3-scroll", x || y);
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map((side) => parseFloat(style.getPropertyValue(`border-${side}-width`)) || 0);
  const at = el.getBoundingClientRect();
  const from = host.getBoundingClientRect();
  offset.top += unit(at.top + top - from.top);
  offset.left += unit(at.left + left - from.left);
  host.style.top = px(offset.top);
  host.style.left = px(offset.left);
  const box = { top: at.top + top, right: at.right - right, bottom: at.bottom - bottom, left: at.left + left };
  host.style.width = px(unit(box.right - box.left));
  host.style.height = px(unit(box.bottom - box.top));
  // Ancestors between the element and the host's containing block clip the element but not
  // the host, so clip the host to them; anything further up clips both already. An absolute
  // element shares the host's containing block; a fixed one is not clipped here.
  const clip = { ...box };
  const html = document.documentElement;
  const propagated = getComputedStyle(html).overflow === "visible";
  if (!/absolute|fixed/.test(style.position)) {
    for (let node = el.parentElement; node && node !== html; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (holds(s)) break;
      // The body's overflow belongs to the viewport while html's is visible.
      if (node === document.body && propagated) continue;
      const r = node.getBoundingClientRect();
      if (clipping.test(s.overflowY)) {
        clip.top = Math.max(clip.top, r.top + node.clientTop);
        clip.bottom = Math.min(clip.bottom, r.top + node.clientTop + node.clientHeight);
      }
      if (clipping.test(s.overflowX)) {
        clip.left = Math.max(clip.left, r.left + node.clientLeft);
        clip.right = Math.min(clip.right, r.left + node.clientLeft + node.clientWidth);
      }
    }
  }
  const inset = [clip.top - box.top, box.right - clip.right, box.bottom - clip.bottom, clip.left - box.left].map((n) => Math.max(0, n));
  host.style.clipPath = inset.some((n) => n > 0) ? `inset(${inset.map((n) => n + "px").join(" ")})` : "";
}

const bar = useScrollBar({
  view,
  horizontal: () => axes.value.x && !axes.value.y,
  both: () => axes.value.x && axes.value.y,
  scrolls: () => axes.value.x || axes.value.y,
  reduce: () => config.value.motion === "reduce" || !!props.target.closest('[data-j3-motion="reduce"]'),
  observe: () => [...props.target.children],
  measured: place,
});

// While shown, follow the element through layout shifts and ancestor scrolling.
let frame = 0;
const follow = () => {
  place();
  frame = requestAnimationFrame(follow);
};
watch(bar.shown, (shown) => {
  cancelAnimationFrame(frame);
  if (shown) follow();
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
  props.host.addEventListener("j3-scroll-place", place);
  children?.observe(props.target, { childList: true });
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  for (const [type, handler, options] of listeners) {
    props.target.removeEventListener(type, handler as EventListener, { capture: !!(options && "capture" in options) });
  }
  props.host.removeEventListener("pointerenter", enter);
  props.host.removeEventListener("pointerleave", leave);
  props.host.removeEventListener("j3-scroll-place", place);
  children?.disconnect();
});
</script>

<template>
  <ScrollGutters :bar="bar" />
</template>
