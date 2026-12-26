<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useJ3Config } from "../config";
import { useScrollBar } from "../primitives/scroll-bar";
import ScrollGutters from "./ScrollGutters.vue";

// Internal: the j3w1 bar v-j3-scroll draws over an element that scrolls itself.
// The host is the element's next sibling, placed over its padding box with the
// element's own kind of positioning (fixed for a fixed element, else absolute), so
// both share a containing block, nothing is wrapped and nothing in the layout moves.
// It is placed again after every patch of the element itself (an element v-for move
// or a sibling inserted above), before it shows and on every frame while it is shown.
// A component whose root carries the directive, or a TransitionGroup leave, calls no
// update hook on a move, so its host is placed when it next shows. While hidden its
// gutters take no pointer events, so a host that a layout change left behind is inert.
const props = defineProps<{ target: HTMLElement; host: HTMLElement }>();
const config = useJ3Config();
const view = shallowRef<HTMLElement | null>(props.target);
const axes = ref({ x: false, y: false });
const scrolling = /(auto|scroll)/;
const clipping = /(auto|scroll|hidden|clip)/;
// An ancestor that is the containing block of an absolutely placed host. A display
// contents node makes no box, and transform and containment do not apply to an
// inline box, so neither holds the host on those grounds.
const holds = (s: CSSStyleDeclaration) => {
  if (s.display === "contents") return false;
  if (s.position !== "static") return true;
  if (s.display === "inline") return false;
  return s.transform !== "none" || s.filter !== "none" || /paint|layout|strict|content/.test(s.contain);
};

// Layout snaps to 1/64 px and a style value keeps three decimals, so each
// offset is kept here and written half a unit up, which floors to the exact unit.
const offset = { top: 0, left: 0 };
const unit = (value: number) => Math.round(value * 64) / 64;
const px = (value: number) => value + 1 / 128 + "px";

// Placing runs in three steps so a batch of hosts after one patch moves every host
// first, then reads every layout, then writes every style, with no layout forced
// in between: restore (DOM only), measure (reads only) and the write it returns.
function restore() {
  const { target: el, host } = props;
  if (!el.isConnected) return;
  // A keyed move takes only the element; bring the host back beside it.
  if (el.nextElementSibling !== host) el.after(host);
  const fixed = getComputedStyle(el).position === "fixed";
  if ((host.style.position === "fixed") !== fixed) {
    host.style.position = fixed ? "fixed" : "";
    offset.top = offset.left = 0;
    host.style.top = host.style.left = "0px";
  }
}

// What the last placement saw, so a patch that changed nothing here skips the walk.
let seen = "";

function measure(skipSame = false): (() => void) | undefined {
  const { target: el, host } = props;
  if (!el.isConnected) return;
  const style = getComputedStyle(el);
  const at = el.getBoundingClientRect();
  const from = host.getBoundingClientRect();
  const now = [at.top, at.left, at.width, at.height, from.top, from.left, from.width, style.overflowX, style.overflowY, style.position].join(" ");
  if (skipSame && now === seen) return;
  const x = scrolling.test(style.overflowX);
  const y = scrolling.test(style.overflowY);
  const [top, right, bottom, left] = ["top", "right", "bottom", "left"].map((side) => parseFloat(style.getPropertyValue(`border-${side}-width`)) || 0);
  const shift = { top: unit(at.top + top - from.top), left: unit(at.left + left - from.left) };
  const box = { top: at.top + top, right: at.right - right, bottom: at.bottom - bottom, left: at.left + left };
  // Ancestors between the element and the host's containing block clip the element but not
  // the host, so clip the host to them; anything further up clips both already. An absolute
  // or fixed element shares the host's containing block, so it needs no clip here.
  const clip = { ...box };
  const html = document.documentElement;
  const propagated = getComputedStyle(html).overflow === "visible";
  // Where the host's containing block ends. An element that ends inside it caps the host there, so a
  // width from before a resize never widens the page. Unknown for an absolute or fixed element: no cap.
  // clientWidth is a whole number, so a page or pane 1265.33 px wide reads as 1265: hence the 1 px below.
  let edge = -Infinity;
  if (!/absolute|fixed/.test(style.position)) {
    edge = html.clientWidth - window.scrollX;
    for (let node = el.parentElement; node && node !== html; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (holds(s)) {
        edge = node.getBoundingClientRect().left + node.clientLeft + node.clientWidth - node.scrollLeft;
        break;
      }
      // A display contents node draws no box, so its own overflow clips nothing.
      if (s.display === "contents") continue;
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
  return () => {
    seen = now;
    if (x !== axes.value.x || y !== axes.value.y) axes.value = { x, y };
    el.classList.toggle("j3-scroll", x || y);
    offset.top += shift.top;
    offset.left += shift.left;
    host.style.top = px(offset.top);
    host.style.left = px(offset.left);
    host.style.width = px(unit(box.right - box.left));
    host.style.maxWidth = box.right <= edge + 1 ? `calc(100% - ${offset.left - 1 / 128}px)` : "";
    host.style.height = px(unit(box.bottom - box.top));
    host.style.clipPath = inset.some((n) => n > 0) ? `inset(${inset.map((n) => n + "px").join(" ")})` : "";
  };
}

function place() {
  restore();
  measure()?.();
}

// A batch from the directive: restore now, and hand measure to the batch.
const batched = (event: Event) => {
  restore();
  (event as CustomEvent<Array<() => (() => void) | undefined>>).detail.push(() => measure(true));
};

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
  ? new MutationObserver((records) => {
      for (const rec of records) for (const node of rec.addedNodes) if (node.nodeType === 1) bar.observe(node as Element);
      bar.measure();
    })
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
  props.host.addEventListener("j3-scroll-place", batched);
  children?.observe(props.target, { childList: true });
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  for (const [type, handler, options] of listeners) {
    props.target.removeEventListener(type, handler as EventListener, { capture: !!(options && "capture" in options) });
  }
  props.host.removeEventListener("pointerenter", enter);
  props.host.removeEventListener("pointerleave", leave);
  props.host.removeEventListener("j3-scroll-place", batched);
  children?.disconnect();
});
</script>

<template>
  <ScrollGutters :bar="bar" />
</template>
