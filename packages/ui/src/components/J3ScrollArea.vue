<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { useScrollMemory } from "../primitives/memory";
import { SCROLL, scrollAreaDefaults, scrollTrack, type J3ScrollAreaProps, type ScrollTrack } from "../metadata/scroll-area";

export type { J3ScrollAreaProps } from "../metadata/scroll-area";

const props = withDefaults(defineProps<J3ScrollAreaProps>(), scrollAreaDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const view = useTemplateRef<HTMLDivElement>("view");
const content = useTemplateRef<HTMLDivElement>("content");

const main = reactive({ size: 0, total: 0, offset: 0 });
const cross = reactive({ size: 0, total: 0, offset: 0 });
const inside = ref(false);
const focused = ref(false);
const recent = ref(false);
const hot = ref<string | false>(false);
const dragging = ref<string | false>(false);

const tracks = computed(() => {
  const list: ScrollTrack[] = [];
  const first = scrollTrack(main, props.horizontal);
  if (first) list.push(first);
  const second = props.both && !props.horizontal ? scrollTrack(cross, true) : null;
  if (second) list.push(second);
  return list;
});
const small = computed(() => main.size > 0 && main.size < SCROLL.small);
const shown = computed(() => recent.value || dragging.value !== false || inside.value || focused.value);

function measure() {
  const v = view.value;
  if (!v) return;
  main.size = props.horizontal ? v.clientWidth : v.clientHeight;
  main.total = props.horizontal ? v.scrollWidth : v.scrollHeight;
  main.offset = props.horizontal ? v.scrollLeft : v.scrollTop;
  cross.size = v.clientWidth;
  cross.total = v.scrollWidth;
  cross.offset = v.scrollLeft;
  reserve();
}

// On touch the indicator overlays the content, so vertical content that
// scrolls keeps room for it when its own end padding is narrower.
let coarse: MediaQueryList | null = null;
function reserve() {
  const c = content.value;
  if (!c || props.horizontal || props.both) return;
  const need = !!coarse?.matches && main.total - main.size > 1;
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

let idle: ReturnType<typeof setTimeout> | undefined;
let quiet = false;
let touched = false;
function flash() {
  recent.value = true;
  clearTimeout(idle);
  idle = setTimeout(() => (recent.value = false), SCROLL.idle);
}
// Programmatic jumps (toTop, a restored position) do not show the indicator.
function onScroll() {
  measure();
  if (quiet) quiet = false;
  else flash();
}
function leave(event: PointerEvent) {
  inside.value = false;
  hot.value = false;
  if (event.pointerType !== "touch") flash();
}
function notePointer(event: PointerEvent) {
  touched = event.pointerType === "touch";
}
function focusIn(event: FocusEvent) {
  const target = event.target as Element;
  focused.value = !touched && target.matches(":focus-visible");
}
function focusOut() {
  if (focused.value) flash();
  focused.value = false;
}

// Restore needs a stable key: scrollKey, or the label plus this area's order
// among areas with the same label on the page. Unlabelled areas without a
// scrollKey do not restore, because no key survives a reload for them.
function memoryKey() {
  if (props.scrollKey) return props.scrollKey;
  const same = [...document.querySelectorAll(".j3-scroll-area > .j3-scroll-area-viewport[aria-label]")]
    .filter((other) => other.getAttribute("aria-label") === props.label);
  return `${props.label}#${Math.max(0, same.indexOf(view.value as Element))}`;
}
useScrollMemory(
  memoryKey,
  computed(() => (props.restore && (props.scrollKey || props.label) ? view.value : null)),
  undefined,
  () => (quiet = true),
);

function moveBy(track: ScrollTrack, by: number) {
  if (view.value) view.value[track.key] += by;
}
function page(event: PointerEvent, track: ScrollTrack) {
  if (event.button !== 0) return;
  const along = track.across ? event.offsetX : event.offsetY;
  moveBy(track, (along < track.position ? -1 : 1) * track.size * SCROLL.page);
}
function gutterWheel(event: WheelEvent, track: ScrollTrack) {
  const delta = track.across ? event.deltaX || event.deltaY : event.deltaY;
  if ((delta > 0 && track.offset < track.max) || (delta < 0 && track.offset > 0)) {
    event.preventDefault();
    moveBy(track, delta);
  }
}

// One pointer drags the thumb. Escape cancels and restores the start.
let endDrag: ((commit: boolean) => void) | null = null;
function startDrag(event: PointerEvent, track: ScrollTrack) {
  const v = view.value;
  if (event.button !== 0 || !v || endDrag) return;
  const node = event.currentTarget as HTMLElement;
  const id = event.pointerId;
  const origin = track.across ? event.clientX : event.clientY;
  const base = v[track.key];
  dragging.value = track.key;
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id || !track.travel) return;
    v[track.key] = base + ((track.across ? e.clientX : e.clientY) - origin) * track.max / track.travel;
  };
  // A lost capture keeps the position; only Escape or a cancelled pointer restores it.
  const up = (e: PointerEvent) => { if (e.pointerId === id) endDrag?.(e.type !== "pointercancel"); };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    endDrag?.(false);
  };
  endDrag = (commit) => {
    endDrag = null;
    node.removeEventListener("pointermove", move);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) node.removeEventListener(type, up);
    window.removeEventListener("keydown", key, true);
    if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
    if (!commit) v[track.key] = base;
    dragging.value = false;
  };
  node.setPointerCapture?.(id);
  node.addEventListener("pointermove", move);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) node.addEventListener(type, up);
  window.addEventListener("keydown", key, true);
}

// Blink can latch a first wheel to a fractional end. When the area is at its
// edge and neither it nor its ancestors moved after two paints, hand the delta
// to the nearest ancestor that can still scroll (R06: never trap the page).
function edgeWheel(event: WheelEvent) {
  const v = view.value;
  if (!v || props.horizontal || !event.deltaY || event.ctrlKey || event.shiftKey || event.defaultPrevented) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (getComputedStyle(v).overscrollBehaviorY !== "auto") return;
  const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? v.clientHeight : 1);
  const end = v.scrollHeight - v.clientHeight;
  const start = v.scrollTop;
  if (end < 1 || (dy > 0 ? start < end - SCROLL.edge : start > SCROLL.edge)) return;
  for (let el = event.target as Element | null; el && el !== v; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
  }
  const chain: [Element, number][] = [];
  let target: Element | undefined;
  for (let el = v.parentElement; el; el = el.parentElement) {
    const style = getComputedStyle(el);
    if (el.scrollHeight <= el.clientHeight + 1 || !/(auto|scroll)/.test(style.overflowY)) continue;
    chain.push([el, el.scrollTop]);
    if (!target && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 1)) target = el;
    if (style.overscrollBehaviorY !== "auto") break;
  }
  if (!target) return;
  const y = window.scrollY;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (v.isConnected && !event.defaultPrevented && window.scrollY === y && Math.abs(v.scrollTop - start) < 2
      && chain.every(([el, top]) => el.scrollTop === top)) target!.scrollTop += dy;
  }));
}

// A fling can stop a pixel short of an edge; settle there so the next swipe reaches the page.
function settle() {
  const v = view.value;
  if (!v) return;
  const key = props.horizontal ? "scrollLeft" : "scrollTop";
  const max = props.horizontal ? v.scrollWidth - v.clientWidth : v.scrollHeight - v.clientHeight;
  const at = v[key];
  const to = max - at > 0 && max - at < SCROLL.edge ? max : at > 0 && at < SCROLL.edge ? 0 : null;
  if (to !== null) {
    quiet = true;
    v[key] = to;
  }
}

function toTop(behavior: "instant" | "smooth" = "instant") {
  const v = view.value;
  if (!v) return;
  if (v.scrollTop) quiet = true;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    || !!v.closest('.j3-provider[data-j3-motion="reduce"]');
  v.scrollTo({ top: 0, behavior: behavior === "smooth" && !reduce ? "smooth" : "instant" });
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  coarse = window.matchMedia?.("(pointer: coarse) and (not (forced-colors: active))") ?? null;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(measure);
    if (view.value) observer.observe(view.value);
    if (content.value) observer.observe(content.value);
  }
  measure();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  clearTimeout(idle);
  endDrag?.(true);
});

defineExpose({ view, measure, toTop });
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
    @pointerdown.capture="notePointer"
    @pointerenter="inside = $event.pointerType !== 'touch'"
    @pointerleave="leave"
    @focusin="focusIn"
    @focusout="focusOut"
  >
    <div
      ref="view"
      class="j3-scroll-area-viewport"
      :tabindex="tracks.length ? 0 : undefined"
      :role="label ? 'region' : undefined"
      :aria-label="label"
      @scroll.passive="onScroll"
      @scrollend="settle"
      @wheel.passive="edgeWheel"
    >
      <div ref="content" class="j3-scroll-area-content"><slot /></div>
    </div>
    <div
      v-for="track in tracks"
      :key="track.key"
      :class="['j3-scroll-area-gutter', {
        'j3-scroll-area-gutter--across': track.across,
        'j3-scroll-area-gutter--shown': shown,
        'j3-scroll-area-gutter--expanded': dragging === track.key || hot === track.key,
      }]"
      aria-hidden="true"
      @pointerenter="hot = $event.pointerType === 'touch' ? false : track.key"
      @pointerleave="hot = false"
      @pointerdown.self="page($event, track)"
      @wheel="gutterWheel($event, track)"
    >
      <template v-if="!track.short">
        <span v-for="dir in [-1, 1]" :key="dir" :class="['j3-scroll-area-arrow', { 'j3-scroll-area-arrow--end': dir === 1 }]"
          @click="moveBy(track, dir * SCROLL.line)">
          <svg viewBox="0 0 11 9" width="11" height="9" focusable="false">
            <path d="M.8 7.7 5.5 1l4.7 6.7Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" />
          </svg>
        </span>
      </template>
      <span
        class="j3-scroll-area-thumb"
        :style="track.across ? { width: track.length + 'px', left: track.position + 'px' } : { height: track.length + 'px', top: track.position + 'px' }"
        @pointerdown="startDrag($event, track)"
      />
    </div>
  </div>
</template>
