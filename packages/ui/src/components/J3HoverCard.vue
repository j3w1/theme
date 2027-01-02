<script lang="ts">
// Single open hover card per document + sibling hover glide window. WeakMap keeps per-document state isolated and tree-shakeable.
const openCards = new WeakMap<Document, () => void>();
const recentClose = new WeakMap<Document, { close: () => void; el: HTMLElement; at: number }>();

/** Keeps a press that began on the sheet scrim from reaching underlying controls even after the scrim unmounts. */
function holdScrimPress(scrim: HTMLElement, id: number) {
  const doc = scrim.ownerDocument;
  const types = ["pointerdown", "pointerup", "pointercancel", "click", "dblclick"];
  let up = false;
  let clicked = false;
  let other = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const release = () => {
    clearTimeout(timer);
    for (const type of types) doc.removeEventListener(type, guard, true);
  };
  function guard(event: Event) {
    if (!event.isTrusted) return;
    const pointer = (event as PointerEvent).pointerId;
    if (event.type === "pointerdown") {
      if (pointer === id) release();
      else if (up) other = true;
      return;
    }
    if (event.type === "dblclick" ? !clicked : pointer === undefined ? other : pointer !== id) return;
    if (!scrim.isConnected) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    if (event.type === "pointercancel") release();
    else if (event.type === "click") {
      clicked = true;
      clearTimeout(timer);
      timer = setTimeout(release);
    } else if (event.type === "pointerup" && !up) {
      up = true;
      timer = setTimeout(release, 1000);
    }
  }
  for (const type of types) doc.addEventListener(type, guard, true);
}

const swallowScrim = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  holdScrimPress(event.currentTarget as HTMLElement, (event as PointerEvent).pointerId);
};
const stopScrim = (event: Event) => event.stopPropagation();
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onDeactivated, onMounted, provide, ref, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { buttonGroupKey } from "../primitives/button-row";
import { pushOverlayLayer, returnFocus, type OverlayLayerHandle } from "../primitives/interaction";
import { lockModalScroll, unlockModalScroll } from "../primitives/modal";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import {
  HOVERCARD_GLIDE,
  HOVERCARD_GRACE,
  HOVERCARD_MARGIN,
  HOVERCARD_MIN_WIDTH,
  hoverCardDefaults,
  hoverCardPlace,
  type HoverCardSide,
  type HoverCardView,
  type J3HoverCardEvents,
  type J3HoverCardMethods,
  type J3HoverCardProps,
  type J3HoverCardSlots,
} from "../metadata/hovercard";

export type {
  J3HoverCardEvents,
  J3HoverCardMethods,
  J3HoverCardProps,
  J3HoverCardSlots,
} from "../metadata/hovercard";

const props = withDefaults(defineProps<J3HoverCardProps>(), hoverCardDefaults);
const emit = defineEmits<J3HoverCardEvents>();
defineSlots<J3HoverCardSlots>();
const selectable = useSelectable("content", () => props.selectable);
// Buttons inside a hover card (including the phone sheet Close button) are not grouped with an enclosing J3ButtonGroup.
provide(buttonGroupKey, false);

const id = useId();
const root = useTemplateRef<HTMLElement>("root");
const trigger = useTemplateRef<HTMLElement>("trigger");
const card = useTemplateRef<HTMLElement>("card");

const own = ref(false);
const isOpen = computed(() => !props.disabled && (props.open ?? own.value));
// Initializes false on server for SSR/hydration parity; switches to true client-side when opening on a coarse pointer.
const sheet = ref(false);
const side = ref<HoverCardSide>("below");
// The server and the hydrating render draw an open card as an empty span: a block inside a paragraph would make the
// HTML parser close it and move the card out of its wrapper. The content follows once mounted, before the card shows.
const ready = ref(false);

let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;
let lastPointerType = "mouse";
let pinned = false;
let restoring = false;
// Where a hovering pointer is. The card is inside the wrapper, so the wrapper alone covers a real pointer.
let overWrap = false;
let overCard = false;
let layer: OverlayLayerHandle | null = null;
let unlockPage: (() => void) | null = null;
let waitingEscapeDoc: Document | null = null;
let describedAnchor: HTMLElement | null = null;

const panelLabel = computed(() => props.label || "Details");
const cardStyle = computed(() => ({ "--_j3-hc-width": `${props.width}px` }));

// Vue's DOM types predate the popover attribute; group custom data/popover bindings in one record.
const manual: Record<string, string> = { popover: "manual" };
const cardAttrs = computed<Record<string, string | undefined>>(() => ({
  popover: "manual",
  "data-side": side.value,
  "data-sheet": sheet.value ? "" : undefined,
  "data-j3-selectable": String(selectable.value),
}));
const scrimAttrs: Record<string, string> = { ...manual, "data-j3-scrim": "" };

const isCoarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const isTapInput = () => isCoarse() || lastPointerType !== "mouse";
const canHover = (event: PointerEvent) => !isCoarse() && (event.pointerType === "mouse" || event.pointerType === "pen");
const isPopoverOpen = (el: HTMLElement | null | undefined) => {
  if (!el) return false;
  try { return el.matches(":popover-open"); } catch { return false; }
};
const matchesFocusVisible = (el: HTMLElement | null) => {
  if (!el) return false;
  try { return el.matches(":focus-visible"); } catch { return false; }
};

function visibleView(): HoverCardView {
  const visual = window.visualViewport;
  const docEl = document.documentElement;
  return {
    x: visual?.offsetLeft ?? 0,
    y: visual?.offsetTop ?? 0,
    width: Math.min(visual?.width ?? innerWidth, docEl.clientWidth || innerWidth),
    height: Math.min(visual?.height ?? innerHeight, docEl.clientHeight || innerHeight),
  };
}

function naturalHeight(el: HTMLElement, height: number): number {
  const viewport = el.querySelector<HTMLElement>(":scope > .j3-hovercard-scroll > .j3-scroll-area-viewport");
  return viewport ? height - viewport.clientHeight + viewport.scrollHeight : height - el.clientHeight + el.scrollHeight;
}

function shadowRootsOf(node: Element | null): ShadowRoot[] {
  const roots = new Set<ShadowRoot>();
  let current = node;
  while (current) {
    const r = current.getRootNode() as Document | ShadowRoot;
    const shadow = r.nodeType === Node.DOCUMENT_FRAGMENT_NODE && "host" in r ? r : null;
    if (shadow) roots.add(shadow);
    current = current.assignedSlot ?? current.parentElement ?? shadow?.host ?? null;
  }
  return [...roots];
}

function triggerAnchor(): HTMLElement | null {
  return trigger.value?.querySelector<HTMLElement>("button, a, input, [tabindex]")
    ?? (trigger.value?.firstElementChild as HTMLElement | null | undefined)
    ?? trigger.value
    ?? null;
}

function attachDescribedBy() {
  detachDescribedBy();
  const target = trigger.value?.querySelector<HTMLElement>("button, a, input, [tabindex]") ?? trigger.value;
  if (!target) return;
  const ids = (target.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  target.setAttribute("aria-describedby", [...new Set([...ids, id])].join(" "));
  describedAnchor = target;
}

function detachDescribedBy() {
  if (!describedAnchor) return;
  const remaining = (describedAnchor.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((token) => token && token !== id);
  if (remaining.length) describedAnchor.setAttribute("aria-describedby", remaining.join(" "));
  else describedAnchor.removeAttribute("aria-describedby");
  describedAnchor = null;
}

function onPendingEscape(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.isComposing) return;
  clearTimers();
}

function setWaitingEscape(on: boolean) {
  if (on) {
    const doc = root.value?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
    if (!doc || waitingEscapeDoc === doc) return;
    setWaitingEscape(false);
    doc.addEventListener("keydown", onPendingEscape, true);
    waitingEscapeDoc = doc;
  } else if (waitingEscapeDoc) {
    waitingEscapeDoc.removeEventListener("keydown", onPendingEscape, true);
    waitingEscapeDoc = null;
  }
}

function clearTimers() {
  clearTimeout(openTimer);
  openTimer = undefined;
  clearTimeout(closeTimer);
  closeTimer = undefined;
  setWaitingEscape(false);
}

const closeSelf = () => hide(false, false);

function claimExclusive(doc: Document | null | undefined) {
  if (!doc) return;
  const prev = openCards.get(doc);
  if (prev && prev !== closeSelf) prev();
  openCards.set(doc, closeSelf);
}

function releaseExclusive(doc: Document | null | undefined, recordGlide = false) {
  if (!doc) return;
  if (openCards.get(doc) === closeSelf) openCards.delete(doc);
  if (recordGlide && root.value?.isConnected) {
    recentClose.set(doc, { close: closeSelf, el: root.value, at: Date.now() });
  }
}

function clearSelfGlide(doc: Document | null | undefined) {
  if (doc && recentClose.get(doc)?.close === closeSelf) {
    recentClose.delete(doc);
  }
}

function clearDocumentGlide(doc: Document | null | undefined) {
  if (doc) recentClose.delete(doc);
}

function canGlideOpen(doc: Document | null | undefined): boolean {
  if (!doc) return false;
  const current = openCards.get(doc);
  if (current && current !== closeSelf) return true;
  const last = recentClose.get(doc);
  return Boolean(last && last.close !== closeSelf && last.el.isConnected && Date.now() - last.at <= HOVERCARD_GLIDE);
}

function setOpen(value: boolean, pin = false, recordGlide = false) {
  if (value && props.disabled) return;
  if (value) {
    if (isOpen.value) {
      pinned ||= pin;
      return;
    }
    const coarseNow = isCoarse();
    sheet.value = coarseNow;
    pinned = pin || coarseNow;
    claimExclusive(root.value?.ownerDocument);
    own.value = true;
    emit("update:open", true);
    return;
  }
  if (!isOpen.value) return;
  pinned = false;
  own.value = false;
  releaseExclusive(root.value?.ownerDocument, recordGlide);
  emit("update:open", false);
}

function show(immediate = false, pin = false) {
  clearTimers();
  if (props.disabled) return;
  if (isOpen.value) {
    pinned ||= pin;
    return;
  }
  if (immediate || props.delay <= 0) {
    setOpen(true, pin);
  } else {
    setWaitingEscape(true);
    openTimer = setTimeout(() => {
      openTimer = undefined;
      setWaitingEscape(false);
      setOpen(true, pin);
    }, props.delay);
  }
}

function restoreFocusToTrigger() {
  const target = triggerAnchor();
  if (!target) return;
  restoring = true;
  try {
    returnFocus(target);
  } finally {
    restoring = false;
  }
}

function hide(grace = false, refocus = false) {
  clearTimers();
  // Losing hover or focus never closes a pinned card.
  if (!isOpen.value || (grace && pinned)) return;
  const run = (recordGlide: boolean) => {
    setOpen(false, false, recordGlide);
    if (refocus) restoreFocusToTrigger();
  };
  if (grace) {
    closeTimer = setTimeout(() => {
      closeTimer = undefined;
      // Pointer or focus, whichever is still inside, keeps the card open (D-054); its own exit starts a new grace.
      if (!overWrap && !overCard && !hasFocusInside()) run(true);
    }, HOVERCARD_GRACE);
  } else {
    run(false);
  }
}

function dismiss(refocus: boolean) {
  hide(false, refocus);
}

function position() {
  const el = card.value;
  const anchor = triggerAnchor();
  if (!el || !anchor || !isOpen.value) return;
  const view = visibleView();
  const coarseNow = isCoarse();
  if (coarseNow !== sheet.value) {
    sheet.value = coarseNow;
    if (coarseNow) pinned = true;
  }
  if (sheet.value) {
    for (const prop of ["left", "top", "min-width", "max-width", "max-height"]) el.style.removeProperty(prop);
    el.style.setProperty("--_j3-view-height", `${Math.round(view.height)}px`);
    el.style.bottom = `${Math.max(0, innerHeight - view.y - view.height)}px`;
    side.value = "below";
    return;
  }
  el.style.removeProperty("bottom");
  el.style.removeProperty("--_j3-view-height");
  const r = anchor.getBoundingClientRect();
  const avail = Math.max(0, view.width - 2 * HOVERCARD_MARGIN);
  el.style.setProperty("--_j3-hc-width", `${Math.min(props.width, avail)}px`);
  el.style.minWidth = `${Math.min(HOVERCARD_MIN_WIDTH, avail)}px`;
  el.style.maxWidth = `${Math.min(props.maxWidth, avail)}px`;
  const box = el.getBoundingClientRect();
  const place = hoverCardPlace(r, { width: box.width, height: naturalHeight(el, box.height) }, view);
  if (!place) {
    if (!pinned) hide(false, false);
    return;
  }
  side.value = place.side;
  el.style.left = `${place.left}px`;
  el.style.top = `${place.top}px`;
  el.style.maxHeight = `${Math.floor(place.maxHeight)}px`;
}

function isWithin(node: EventTarget | null): boolean {
  if (!(node instanceof Node)) return false;
  return Boolean(root.value?.contains(node) || card.value?.contains(node));
}

function hasFocusInside(): boolean {
  const active = (root.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
  return Boolean(active && root.value?.contains(active));
}

function onPointerDown(event: PointerEvent) {
  lastPointerType = event.pointerType || "mouse";
}

function onTriggerEnter(event: PointerEvent) {
  if (!canHover(event)) return;
  overWrap = true;
  show(canGlideOpen(root.value?.ownerDocument), false);
}

function onTriggerLeave(event: PointerEvent) {
  if (event.pointerType !== "touch") overWrap = false;
  if (!canHover(event)) return;
  clearTimers();
  if (isOpen.value) hide(true, false);
}

function onCardEnter(event: PointerEvent) {
  if (canHover(event)) overCard = true;
  clearTimers();
}

function onCardLeave(event: PointerEvent) {
  if (event.pointerType !== "touch") overCard = false;
  if (canHover(event)) hide(true, false);
}

function onFocusIn(event: FocusEvent) {
  if (restoring || props.disabled) return;
  const target = event.target as HTMLElement | null;
  if (target && card.value?.contains(target)) {
    clearTimers();
    return;
  }
  if (!isTapInput() || matchesFocusVisible(target)) {
    show(true, false);
  }
}

function onFocusOut(event: FocusEvent) {
  if (isOpen.value && !isWithin(event.relatedTarget)) hide(true, false);
}

function onClickCapture(event: MouseEvent) {
  // A tap on the trigger opens the card pinned, or pins the one hover or focus opened. While it is open, a click from
  // the keyboard (detail 0) still acts on the trigger, and a click inside the card is the card's own.
  const tapped = isOpen.value
    ? !card.value?.contains(event.target as Node) && (lastPointerType !== "mouse" || (isCoarse() && event.detail > 0))
    : isTapInput();
  if (tapped && !props.disabled) {
    event.preventDefault();
    event.stopPropagation();
    show(true, true);
  }
  lastPointerType = "mouse";
}

function onCardClick(event: MouseEvent) {
  const target = event.target as Element | null;
  if (target?.closest("a[href]")) hide(false, false);
}

function onKeydown(event: KeyboardEvent) {
  lastPointerType = "mouse"; // The click a key makes is not a tap.
  if (event.key !== "Escape" || event.isComposing || event.defaultPrevented || !isOpen.value) return;
  if (layer && !layer.isTop()) return; // An overlay open above the card, such as a popover in it, takes it first.
  event.preventDefault();
  event.stopPropagation();
  clearDocumentGlide(root.value?.ownerDocument);
  hide(false, true);
}

// The open prop closes the card without setOpen; the pin goes with it.
watch(isOpen, (open) => { if (!open) pinned = false; }, { flush: "sync" });

watch(() => props.disabled, (disabled, was) => {
  if (!disabled || was) return;
  clearTimers();
  if (props.open ?? own.value) {
    pinned = false;
    own.value = false;
    releaseExclusive(root.value?.ownerDocument);
    emit("update:open", false);
  }
});

onMounted(() => {
  watch([isOpen, card, ready], ([shown, el, filled], _, onCleanup) => {
    if (!shown || !el || !filled) return;
    const doc = el.ownerDocument;
    claimExclusive(doc);
    // The shared overlay stack: a dialog or popover that holds the card leaves Escape to it while it is on top.
    const handle = layer = pushOverlayLayer(card, root);
    const coarseNow = isCoarse();
    if (coarseNow) {
      sheet.value = true;
      pinned = true;
    } else {
      sheet.value = false;
    }
    attachDescribedBy();
    const scrimEl = el.querySelector<HTMLElement>(":scope > [data-j3-scrim]");
    if (scrimEl && !isPopoverOpen(scrimEl)) scrimEl.showPopover?.();
    if (!isPopoverOpen(el)) el.showPopover?.();
    position();
    if (sheet.value) {
      void nextTick(() => {
        if (!isOpen.value) return;
        el.querySelector<HTMLElement>(".j3-hovercard-close")?.focus({ preventScroll: true });
      });
    }

    const onDocumentEscape = (event: KeyboardEvent) => {
      if (!handle.isTop() || event.key !== "Escape" || event.isComposing || event.defaultPrevented || !isOpen.value) return;
      event.preventDefault();
      event.stopPropagation();
      clearDocumentGlide(doc);
      hide(false, hasFocusInside());
    };
    const onOutsidePointerDown = (event: PointerEvent) => {
      if (!handle.isTop()) return;
      const path = event.composedPath();
      if (scrimEl && path.includes(scrimEl)) return;
      // Direct ::backdrop click when scrim is unavailable reports card itself outside its bounding rect.
      if (event.target === el) {
        const r = el.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
          hide(false, false);
        }
        return;
      }
      if ((!root.value || !path.includes(root.value)) && !path.includes(el)) {
        hide(false, false);
      }
    };

    const anchor = triggerAnchor();
    const sources = [window, window.visualViewport].filter(Boolean) as EventTarget[];
    const scrollers = [...sources, ...shadowRootsOf(anchor)];
    for (const source of sources) source.addEventListener("resize", position);
    for (const source of scrollers) source.addEventListener("scroll", position, true);
    doc.addEventListener("keydown", onDocumentEscape);
    doc.addEventListener("pointerdown", onOutsidePointerDown, true);

    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(position) : null;
    resizeObserver?.observe(el);
    if (anchor) resizeObserver?.observe(anchor);

    const visibility = anchor && typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          if (isOpen.value && !pinned && !sheet.value && entries.length && !entries[entries.length - 1].isIntersecting) {
            hide(false, false);
          }
        })
      : null;
    if (anchor) visibility?.observe(anchor);

    scrimEl?.addEventListener("pointerdown", swallowScrim);
    scrimEl?.addEventListener("touchstart", stopScrim, { passive: true });
    scrimEl?.addEventListener("click", stopScrim);
    scrimEl?.addEventListener("dblclick", stopScrim);
    const dismissScrim = () => hide(false, false);
    scrimEl?.addEventListener("click", dismissScrim);

    onCleanup(() => {
      scrimEl?.removeEventListener("click", dismissScrim);
      handle.remove();
      layer = null;
      overCard = false; // A removed card gets no pointerleave.
      detachDescribedBy();
      releaseExclusive(doc);
      resizeObserver?.disconnect();
      visibility?.disconnect();
      for (const source of sources) source.removeEventListener("resize", position);
      for (const source of scrollers) source.removeEventListener("scroll", position, true);
      doc.removeEventListener("keydown", onDocumentEscape);
      doc.removeEventListener("pointerdown", onOutsidePointerDown, true);
    });
  }, { flush: "post" });

  // The phone sheet holds the page still, on its scrim too, as v1.38 does (html:5237).
  watch(() => (isOpen.value && sheet.value ? card.value : null), (el, _, onCleanup) => {
    if (!el) return;
    const doc = el.ownerDocument;
    lockModalScroll(doc, el);
    unlockPage = () => unlockModalScroll(doc, el);
    onCleanup(() => unlockPage?.());
  }, { flush: "post" });

  ready.value = true;
});

onDeactivated(() => {
  overWrap = false;
  unlockPage?.();
  hide(false, false);
});
onBeforeUnmount(() => {
  clearTimers();
  detachDescribedBy();
  const doc = root.value?.ownerDocument;
  releaseExclusive(doc);
  clearSelfGlide(doc);
});

defineExpose<J3HoverCardMethods>({
  show: () => show(true, false),
  hide: () => hide(false, false),
});
</script>

<template>
  <span
    ref="root"
    class="j3-hovercard-wrap"
    :class="{ 'j3-hovercard-wrap--open': isOpen }"
    data-j3-cmp="J3HoverCard"
    @pointerdown="onPointerDown"
    @pointerenter="onTriggerEnter"
    @pointerleave="onTriggerLeave"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click.capture="onClickCapture"
    @keydown="onKeydown"
  >
    <span ref="trigger" class="j3-hovercard-trigger">
      <slot />
    </span>
    <Transition name="j3-hovercard">
      <span
        v-if="isOpen"
        :id="id"
        ref="card"
        v-bind="cardAttrs"
        role="dialog"
        :aria-label="panelLabel"
        class="j3-hovercard"
        :style="cardStyle"
        @pointerenter="onCardEnter"
        @pointerleave="onCardLeave"
        @click="onCardClick"
        @focusout="onFocusOut"
        @keydown="onKeydown"
      >
        <template v-if="ready">
          <div v-if="sheet" class="j3-hovercard-sheet-head">
            <strong v-if="label">{{ label }}</strong>
            <J3Button
              class="j3-hovercard-close"
              variant="tertiary"
              icon="close"
              aria-label="Close"
              @click="dismiss(true)"
            />
          </div>
          <J3ScrollArea class="j3-hovercard-scroll" :label="panelLabel">
            <slot name="card" :close="() => dismiss(true)" />
          </J3ScrollArea>
          <div v-bind="scrimAttrs" class="j3-hovercard-scrim" aria-hidden="true" />
        </template>
      </span>
    </Transition>
  </span>
</template>
