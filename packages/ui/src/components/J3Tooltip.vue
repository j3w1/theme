<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useSelectable } from "../config";
import J3Kbd from "./J3Kbd.vue";
import { TOOLTIP_DELAY, TOOLTIP_TARGET, tooltipDefaults, tooltipMaxWidth, tooltipPlace, type J3TooltipProps, type TooltipView } from "../metadata/tooltip";

export type { J3TooltipProps } from "../metadata/tooltip";

const props = withDefaults(defineProps<J3TooltipProps>(), tooltipDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const root = ref<HTMLElement>();
const tip = ref<HTMLElement>();
// v-j3-tooltip names the element the hint is for; the component's own is what it wraps.
const given = inject(TOOLTIP_TARGET, null);
const target = given?.el;
const id = given?.id ?? useId();
const owner = () => target ?? root.value;
const control = "button, a, input, [tabindex]";
// The trigger the tooltip describes while shown; null while hidden.
let anchor: HTMLElement | null = null;
let observer: ResizeObserver | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

// Vue's DOM types predate the popover attribute.
const manual: Record<string, string> = { popover: "manual" };
const coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const isOpen = (el: HTMLElement) => { try { return el.matches(":popover-open"); } catch { return false; } };

function view(): TooltipView {
  const visual = window.visualViewport;
  const root = document.documentElement;
  return {
    x: visual?.offsetLeft ?? 0,
    y: visual?.offsetTop ?? 0,
    width: Math.min(visual?.width ?? innerWidth, root.clientWidth),
    height: Math.min(visual?.height ?? innerHeight, root.clientHeight),
  };
}

// While shown, Escape anywhere dismisses it (a hover-shown tip while focus is elsewhere too), and a press
// outside the trigger hides a tip that a tap showed, unless open holds it.
// That Escape is spent on the tip, so a popover or dialog under it stays open.
function escape(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.isComposing) return;
  event.preventDefault();
  hide();
}
function outside(event: PointerEvent) {
  const el = owner();
  if (!props.open && el && !event.composedPath().includes(el)) hide();
}

function listen(add: boolean) {
  if (add) {
    document.addEventListener("keydown", escape, true);
    document.addEventListener("pointerdown", outside, true);
  } else {
    document.removeEventListener("keydown", escape, true);
    document.removeEventListener("pointerdown", outside, true);
  }
  for (const source of [window, window.visualViewport]) {
    if (!source) continue;
    if (add) {
      source.addEventListener("resize", position);
      source.addEventListener("scroll", position, true);
    } else {
      source.removeEventListener("resize", position);
      source.removeEventListener("scroll", position, true);
    }
  }
}

// Escape during the hover delay cancels the pending show; the key is not spent, since no tip is shown.
function cancel(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.isComposing) return;
  clearTimeout(timer);
  waiting(false);
}
function waiting(add: boolean) {
  if (add) document.addEventListener("keydown", cancel, true);
  else document.removeEventListener("keydown", cancel, true);
}

function hide() {
  clearTimeout(timer);
  waiting(false);
  if (!anchor) return;
  listen(false);
  observer?.disconnect();
  observer = null;
  if (tip.value && isOpen(tip.value)) tip.value.hidePopover();
  const described = (anchor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(x => x && x !== id);
  if (described.length) anchor.setAttribute("aria-describedby", described.join(" "));
  else anchor.removeAttribute("aria-describedby");
  anchor = null;
}

function position() {
  const el = tip.value;
  if (!anchor || !el) return;
  const box = view();
  // Measure at the intrinsic width before placing it.
  el.style.maxWidth = tooltipMaxWidth(box) + "px";
  const place = tooltipPlace(anchor.getBoundingClientRect(), el.getBoundingClientRect(), box, coarse());
  if (!place) return hide();
  el.style.left = place.left + "px";
  el.style.top = place.top + "px";
}

function show() {
  clearTimeout(timer);
  waiting(false);
  const el = owner();
  if (!tip.value || !props.text || !el?.isConnected) return;
  if (!anchor) {
    anchor = target?.matches(control) ? target : el.querySelector<HTMLElement>(control) ?? el;
    const ids = (anchor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    anchor.setAttribute("aria-describedby", [...new Set([...ids, id])].join(" "));
    tip.value.showPopover?.();
    listen(true);
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(position);
      observer.observe(anchor);
      observer.observe(tip.value);
    }
  }
  position();
}

// Hover waits; touch shows on tap (below), not on the pointer entering.
function enter(event: PointerEvent) {
  if (event.pointerType === "touch") return;
  clearTimeout(timer);
  waiting(true);
  timer = setTimeout(show, TOOLTIP_DELAY);
}
// Leaving or blurring hides, unless open holds it.
function soft() {
  if (!props.open) hide();
}
function tap() {
  if (coarse()) show();
}

// Text arriving while open holds the tip shows it; otherwise new text only moves a shown tip.
watch(() => props.text, value => value ? (props.open ? show() : position()) : hide(), { flush: "post" });
watch(() => props.open, value => value ? show() : hide(), { flush: "post" });
const listeners = { pointerenter: enter, pointerleave: soft, click: tap, focusin: show, focusout: soft };
onMounted(() => {
  for (const [type, listener] of Object.entries(listeners)) target?.addEventListener(type, listener as EventListener);
  if (props.open) show();
});
onBeforeUnmount(() => {
  for (const [type, listener] of Object.entries(listeners)) target?.removeEventListener(type, listener as EventListener);
  hide();
});
</script>

<template>
  <span
    ref="root"
    class="j3-tooltip"
    data-j3-cmp="J3Tooltip"
    @pointerenter="enter"
    @pointerleave="soft"
    @click="tap"
    @focusin="show"
    @focusout="soft"
  >
    <slot />
    <span :id="id" ref="tip" role="tooltip" v-bind="manual" class="j3-tooltip-tip" :data-j3-selectable="String(selectable)">
      {{ shortcut ? text + " " : text }}<J3Kbd v-if="shortcut">{{ shortcut }}</J3Kbd>
    </span>
  </span>
</template>
