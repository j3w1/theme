import { nextTick, onActivated, onBeforeUnmount, onDeactivated, ref, watch, type Ref } from "vue";
import { pushOverlayLayer, returnFocus, type OverlayLayerHandle } from "./interaction";

/**
 * Shared modal overlay lifecycle for J3Dialog, J3Drawer, and upcoming modal overlays
 * (J3ConfirmDialog, J3ShortcutsDialog, J3Lightbox).
 *
 * Provides:
 * - Reference-counted document scroll lock with scrollbar-width compensation (zero horizontal layout shift).
 * - Native <dialog> showModal() / close() management with fallback for DOM test environments.
 * - Visual viewport CSS variable tracking (--_j3-view-height, --_j3-view-top) for phone keyboards and sheets.
 * - Keyboard focus trap (Tab / Shift+Tab) and focus return to the opener on close.
 * - Backdrop press handling that ignores drags starting inside modal content and prevents touch fall-through.
 * - Pointer-captured swipe-to-dismiss drag primitive (v1.38 drag.js).
 */

interface SavedStyleProp {
  property: string;
  value: string;
  priority: string;
}

interface SavedShorthandProp {
  shorthand: SavedStyleProp;
  longhands: SavedStyleProp[];
}

interface ScrollLockRecord {
  holders: Set<HTMLElement>;
  saved: Array<[CSSStyleDeclaration, SavedShorthandProp]>;
  bodyPaddingRight: SavedStyleProp;
}

const scrollLocks = new WeakMap<Document, ScrollLockRecord>();
const LOCK_PROPS = [
  ["overflow", "hidden"],
  ["overscroll-behavior", "none"],
] as const;

function saveStyleProp(style: CSSStyleDeclaration, property: string): SavedStyleProp {
  return {
    property,
    value: style.getPropertyValue(property),
    priority: style.getPropertyPriority(property),
  };
}

function restoreStyleProp(style: CSSStyleDeclaration, saved: SavedStyleProp): void {
  if (saved.value) style.setProperty(saved.property, saved.value, saved.priority);
  else style.removeProperty(saved.property);
}

function saveShorthandProp(style: CSSStyleDeclaration, property: string): SavedShorthandProp {
  return {
    shorthand: saveStyleProp(style, property),
    longhands: [`${property}-x`, `${property}-y`].map((name) => saveStyleProp(style, name)),
  };
}

function restoreShorthandProp(style: CSSStyleDeclaration, saved: SavedShorthandProp): void {
  style.removeProperty(saved.shorthand.property);
  const [first, second] = saved.longhands;
  const split = Boolean(first && second) && (first.value !== second.value || first.priority !== second.priority);
  if (saved.shorthand.value && !split) {
    restoreStyleProp(style, saved.shorthand);
    return;
  }
  if (saved.longhands.some((lh) => Boolean(lh.value))) {
    for (const lh of saved.longhands) restoreStyleProp(style, lh);
    return;
  }
  restoreStyleProp(style, saved.shorthand);
}

export function lockModalScroll(doc: Document, holder: HTMLElement): void {
  let record = scrollLocks.get(doc);
  if (!record) {
    const { documentElement: html, body, defaultView: view } = doc;
    const scrollbarWidth = Math.max(0, (view?.innerWidth ?? 0) - html.clientWidth);
    const saved: Array<[CSSStyleDeclaration, SavedShorthandProp]> = [];
    const bodyPaddingRight = saveStyleProp(body.style, "padding-right");
    for (const style of [html.style, body.style]) {
      for (const [prop] of LOCK_PROPS) saved.push([style, saveShorthandProp(style, prop)]);
    }
    record = { holders: new Set(), saved, bodyPaddingRight };
    scrollLocks.set(doc, record);
    if (scrollbarWidth > 0) {
      const current = view ? parseFloat(view.getComputedStyle(body).paddingRight) || 0 : 0;
      body.style.setProperty("padding-right", `${current + scrollbarWidth}px`, "important");
    }
    for (const style of [html.style, body.style]) {
      for (const [prop, value] of LOCK_PROPS) style.setProperty(prop, value, "important");
    }
  }
  record.holders.add(holder);
}

export function unlockModalScroll(doc: Document, holder: HTMLElement): void {
  const record = scrollLocks.get(doc);
  if (!record) return;
  record.holders.delete(holder);
  if (record.holders.size > 0) return;
  scrollLocks.delete(doc);
  for (const [style, prop] of record.saved) restoreShorthandProp(style, prop);
  restoreStyleProp(doc.body.style, record.bodyPaddingRight);
}

export function bindModalViewport(el: HTMLElement): () => void {
  if (typeof window === "undefined") return () => {};
  const view = window.visualViewport;
  const update = () => {
    if (view && view.scale > 1.02) return;
    const height = Math.round(view?.height ?? window.innerHeight);
    const top = Math.round(view?.offsetTop ?? 0);
    const bottom = Math.max(0, Math.round(window.innerHeight - top - height));
    for (const [k, v] of [["height", height], ["top", top], ["bottom", bottom]] as const) {
      el.style.setProperty(`--_j3-view-${k}`, `${v}px`);
    }
  };
  update();
  window.addEventListener("resize", update);
  view?.addEventListener("resize", update);
  view?.addEventListener("scroll", update);
  return () => {
    window.removeEventListener("resize", update);
    view?.removeEventListener("resize", update);
    view?.removeEventListener("scroll", update);
  };
}

function isEditableNode(node: HTMLElement | null): boolean {
  if (!node) return false;
  const value = node.getAttribute("contenteditable");
  return value !== null ? value === "" || /^(true|plaintext-only)$/i.test(value) : Boolean(node.isContentEditable);
}

function isEditableHost(node: HTMLElement): boolean {
  return isEditableNode(node) && !isEditableNode(node.parentElement);
}

function isHiddenInAncestry(node: HTMLElement, root: HTMLElement, hasLayout: boolean, view: Window | null): boolean {
  for (let cur: HTMLElement | null = node; cur && cur !== root; cur = cur.parentElement) {
    if (cur.hasAttribute("inert") || cur.hasAttribute("hidden")) return true;
    const parent: HTMLElement | null = cur.parentElement;
    if (parent?.tagName === "DETAILS" && !parent.hasAttribute("open") && cur !== parent.querySelector(":scope > summary")) {
      return true;
    }
    if (!hasLayout) {
      const style = view?.getComputedStyle(cur);
      if (style && (style.display === "none" || style.visibility === "hidden")) return true;
    }
  }
  if (hasLayout) {
    if (node.getClientRects().length === 0) return true;
    const style = view?.getComputedStyle(node);
    if (style && style.visibility === "hidden") return true;
  }
  return false;
}

const TAB_TAGS = /^(BUTTON|INPUT|SELECT|TEXTAREA|IFRAME|OBJECT|EMBED)$/;
const DRAG_END_EVENTS = ["pointerup", "pointercancel", "lostpointercapture"] as const;

function sequentialTabOrder(
  node: HTMLElement,
  root: HTMLElement,
  hasLayout: boolean,
  view: Window | null,
): number {
  if (node.matches(":disabled") || (node.tagName === "INPUT" && (node as HTMLInputElement).type === "hidden")) return -1;

  const rawTabIndex = node.getAttribute("tabindex");
  if (rawTabIndex !== null) {
    const parsed = Number.parseInt(rawTabIndex.trim(), 10);
    if (!Number.isNaN(parsed)) return parsed < 0 ? -1 : parsed;
  }

  // Named radio groups are keyed by (form owner, name): when one is checked, only it is a sequential tab stop.
  if (node.tagName === "INPUT" && (node as HTMLInputElement).type === "radio") {
    const radio = node as HTMLInputElement;
    if (radio.name && !radio.checked) {
      for (const candidate of root.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')) {
        if (
          candidate !== radio &&
          candidate.name === radio.name &&
          candidate.form === radio.form &&
          !candidate.matches(":disabled") &&
          !isHiddenInAncestry(candidate, root, hasLayout, view)
        ) {
          return -1;
        }
      }
    }
    return 0;
  }

  const tag = node.tagName;
  if (
    TAB_TAGS.test(tag) ||
    ((tag === "A" || tag === "AREA") && node.hasAttribute("href")) ||
    ((tag === "AUDIO" || tag === "VIDEO") && node.hasAttribute("controls")) ||
    (tag === "SUMMARY" && node.parentElement?.tagName === "DETAILS" && node === node.parentElement.querySelector(":scope > summary")) ||
    (tag === "DETAILS" && !node.querySelector(":scope > summary")) ||
    isEditableHost(node)
  ) {
    return 0;
  }
  // Catch any other host-native sequential tab stop (e.g. custom form-associated elements), excluding inner editing children.
  if (node.tabIndex >= 0 && !(node.isContentEditable && node.parentElement?.isContentEditable)) {
    return node.tabIndex;
  }
  return -1;
}

export function modalFocusables(root: HTMLElement): HTMLElement[] {
  const view = root.ownerDocument.defaultView;
  const hasLayout = root.getClientRects().length > 0;
  const found: Array<{ node: HTMLElement; order: number; index: number }> = [];
  let index = 0;
  for (const el of root.querySelectorAll<HTMLElement>("*")) {
    const order = sequentialTabOrder(el, root, hasLayout, view);
    if (order < 0 || isHiddenInAncestry(el, root, hasLayout, view)) continue;
    found.push({ node: el, order, index: index++ });
  }
  // Sequential keyboard focus order: positive tabindex ascending first, then order 0 in DOM order.
  found.sort((a, b) => {
    const ka = a.order > 0 ? a.order : Number.POSITIVE_INFINITY;
    const kb = b.order > 0 ? b.order : Number.POSITIVE_INFINITY;
    return ka !== kb ? ka - kb : a.index - b.index;
  });
  return found.map((entry) => entry.node);
}

const NO_SCROLL = { preventScroll: true } as const;

export function focusModalInitial(root: HTMLElement): void {
  const preferred = root.querySelector<HTMLElement>(
    '[data-initial]:not(:disabled), footer button:not(:disabled), input:not(:disabled):not([type="hidden"])',
  );
  const candidates = modalFocusables(root);
  const target = (preferred && candidates.includes(preferred) ? preferred : candidates[0]) ?? root;
  if (target === root && !root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
  target.focus(NO_SCROLL);
}

export function trapModalTab(event: KeyboardEvent, root: HTMLElement): void {
  if (event.key !== "Tab") return;
  const controls = modalFocusables(root);
  if (!controls.length) {
    event.preventDefault();
    root.focus(NO_SCROLL);
    return;
  }
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  const active = root.ownerDocument.activeElement as HTMLElement | null;
  const wrap = () => {
    event.preventDefault();
    (event.shiftKey ? last : first).focus(NO_SCROLL);
  };
  if (!active || !root.contains(active) || active === root || active === (event.shiftKey ? first : last)) {
    wrap();
    return;
  }
  // If focus sits on a non-tab-stop inside root (e.g. tabindex="-1") with no tab stop further in that direction, wrap.
  if (!controls.includes(active)) {
    const bit = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    if (!controls.some((ctrl) => Boolean(active.compareDocumentPosition(ctrl) & bit))) wrap();
  }
}

export interface DragHandlers {
  move?: (event: PointerEvent) => void;
  commit?: (event: PointerEvent | null) => void;
  restore?: () => void;
  finish?: (reason: "commit" | "cancel" | "lost") => void;
}

/** One pointer-captured drag transaction per pointer (v1.38 drag.js). Escape cancels and restores. */
export function useDrag() {
  const active = new Map<number, (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancelAll(): void {
    for (const end of [...active.values()]) end(null, "cancel");
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
  });

  function onEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !active.size) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelAll();
  }

  return (event: PointerEvent, handlers: DragHandlers): boolean => {
    if (event.button !== 0 || active.has(event.pointerId)) return false;
    const node = event.currentTarget as HTMLElement | null;
    if (!node) return false;
    const id = event.pointerId;
    try {
      node.setPointerCapture?.(id);
    } catch {
      // Synthetic PointerEvents without an active pointer id in unit tests do not require capture.
    }
    const track = (ev: PointerEvent) => {
      if (ev.pointerId === id) handlers.move?.(ev);
    };
    const end = (ev: PointerEvent | null, forced?: "commit" | "cancel" | "lost") => {
      if (!active.has(id) || (ev && ev.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      for (const type of DRAG_END_EVENTS) node.removeEventListener(type, end);
      if (!active.size && typeof window !== "undefined") {
        window.removeEventListener("keydown", onEscape, true);
      }
      try {
        if (node.hasPointerCapture?.(id)) node.releasePointerCapture?.(id);
      } catch {
        // Ignore release errors when capture was already lost.
      }
      const result: "commit" | "cancel" | "lost" =
        forced ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") handlers.commit?.(ev);
      if (result === "cancel") handlers.restore?.();
      handlers.finish?.(result);
    };
    active.set(id, end);
    node.addEventListener("pointermove", track);
    for (const type of DRAG_END_EVENTS) node.addEventListener(type, end);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", onEscape, true);
    }
    return true;
  };
}

export type ModalDismissSource = "escape" | "backdrop" | "swipe" | "close";

export interface UseModalDialogOptions {
  open: () => boolean;
  persistent: () => boolean;
  busy: () => boolean;
  specimen: boolean;
  surface: Readonly<Ref<HTMLElement | null>>;
  emitClose: () => void;
}

export function useModalDialog(options: UseModalDialogOptions) {
  const bodyUnderflow = ref(false);
  let previousFocus: HTMLElement | null = null;
  let cleanupViewport: (() => void) | null = null;
  let overlayHandle: OverlayLayerHandle | null = null;
  let lockedDoc: Document | null = null;
  let lockedEl: HTMLElement | null = null;
  let pointerStartedInside = false;
  let bodyResize: ResizeObserver | null = null;
  let deactivated = false;
  let unmounted = false;

  function isBusyNow(): boolean {
    if (options.busy()) return true;
    const el = options.surface.value;
    return Boolean(el?.querySelector('[aria-busy="true"]'));
  }

  function requestDismiss(source: ModalDismissSource): void {
    if (options.specimen) return;
    if (isBusyNow()) return;
    if (options.persistent() && source !== "close") return;
    options.emitClose();
  }

  function bodyViewport(): HTMLElement | null {
    return options.surface.value?.querySelector<HTMLElement>(".j3-dialog-body > .j3-scroll-area-viewport") ?? null;
  }

  function hasUnderflow(vp: HTMLElement): boolean {
    return vp.scrollHeight - vp.clientHeight - vp.scrollTop > 1;
  }

  function measureUnderflow(): void {
    const vp = bodyViewport();
    bodyUnderflow.value = vp ? hasUnderflow(vp) : false;
  }

  function watchBodyUnderflow(): void {
    bodyResize?.disconnect();
    bodyResize = null;
    measureUnderflow();
    const vp = bodyViewport();
    const content = vp?.firstElementChild as HTMLElement | null;
    if (!vp || typeof ResizeObserver !== "function") return;
    bodyResize = new ResizeObserver(measureUnderflow);
    bodyResize.observe(vp);
    if (content) bodyResize.observe(content);
  }

  function cleanupOpenState(restoreFocus = true): void {
    bodyResize?.disconnect();
    bodyResize = null;
    bodyUnderflow.value = false;
    cleanupViewport?.();
    cleanupViewport = null;
    overlayHandle?.remove();
    overlayHandle = null;
    if (lockedDoc && lockedEl) {
      unlockModalScroll(lockedDoc, lockedEl);
      lockedDoc = null;
      lockedEl = null;
    }
    if (previousFocus) {
      const target = previousFocus;
      previousFocus = null;
      if (restoreFocus) returnFocus(target);
    }
  }

  function hideDialog(restoreFocus = true): void {
    cleanupOpenState(restoreFocus);
    const el = options.surface.value as HTMLDialogElement | null;
    if (el && (el.open || el.hasAttribute("open"))) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
    }
  }

  function openNativeTopLayer(el: HTMLDialogElement): void {
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    overlayHandle?.remove();
    overlayHandle = pushOverlayLayer(options.surface, undefined, true);
  }

  async function showDialog(): Promise<void> {
    if (options.specimen || deactivated || unmounted) return;
    if (typeof document !== "undefined") {
      previousFocus = document.activeElement as HTMLElement | null;
    }
    await nextTick();
    const el = options.surface.value as HTMLDialogElement | null;
    if (!options.open() || deactivated || unmounted || !el || !el.isConnected) return;
    if (!el.open && !el.hasAttribute("open")) openNativeTopLayer(el);
    else {
      overlayHandle?.remove();
      overlayHandle = pushOverlayLayer(options.surface, undefined, true);
    }
    lockedDoc = el.ownerDocument;
    lockedEl = el;
    lockModalScroll(lockedDoc, lockedEl);
    cleanupViewport?.();
    cleanupViewport = bindModalViewport(el);
    focusModalInitial(el);
    watchBodyUnderflow();
  }

  watch(
    options.open,
    async (yes) => {
      if (options.specimen) {
        if (yes) {
          await nextTick();
          watchBodyUnderflow();
        }
        return;
      }
      if (!yes) {
        hideDialog();
        return;
      }
      await showDialog();
    },
    { immediate: true, flush: "post" },
  );

  onDeactivated(() => {
    deactivated = true;
    hideDialog(false);
  });

  onActivated(() => {
    deactivated = false;
    if (options.open()) {
      void showDialog();
    }
  });

  onBeforeUnmount(() => {
    unmounted = true;
    hideDialog(false);
  });

  function onSubmit(event: Event): void {
    if (options.specimen || event.defaultPrevented || !isBusyNow()) return;
    const submitter = (event as SubmitEvent).submitter as HTMLElement | null | undefined;
    const target = event.target as Element | null;
    const method = submitter?.getAttribute?.("formmethod") ?? (target?.tagName === "FORM" ? target.getAttribute("method") : null);
    if (method?.trim().toLowerCase() === "dialog") event.preventDefault();
  }

  function onClose(event: Event): void {
    if (options.specimen || event.target !== options.surface.value) return;
    const el = options.surface.value as HTMLDialogElement | null;
    // Ignore stale close events if the dialog has already been reopened.
    if (el && (el.open || el.hasAttribute("open"))) return;
    if (!deactivated && !unmounted && options.open() && isBusyNow()) {
      if (el?.isConnected) {
        openNativeTopLayer(el);
        if (!el.contains(el.ownerDocument.activeElement)) focusModalInitial(el);
      }
      return;
    }
    cleanupOpenState(!deactivated && !unmounted);
    if (!deactivated && !unmounted && options.open()) {
      options.emitClose();
    }
  }

  function onPointerDown(event: PointerEvent): void {
    pointerStartedInside = event.target !== options.surface.value;
  }

  function onClick(event: MouseEvent): void {
    const startedInside = pointerStartedInside;
    pointerStartedInside = false;
    if (options.specimen || startedInside) return;
    if (event.target === options.surface.value) {
      requestDismiss("backdrop");
    }
  }

  function onCancel(event: Event): void {
    event.preventDefault();
    if (overlayHandle && !overlayHandle.isTop()) return;
    requestDismiss("escape");
  }

  function onKeydown(event: KeyboardEvent): void {
    if (options.specimen || event.isComposing) return;
    if (event.key === "Escape" && !event.defaultPrevented) {
      // Give any topmost popup/overlay (e.g. J3Popover) first refusal on Escape.
      if (overlayHandle && !overlayHandle.isTop()) return;
      event.preventDefault();
      requestDismiss("escape");
      return;
    }
    const el = options.surface.value;
    if (event.key === "Tab" && el) {
      trapModalTab(event, el);
    }
  }

  function onBodyScroll(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (target?.classList.contains("j3-scroll-area-viewport") && target.parentElement?.classList.contains("j3-dialog-body")) {
      bodyUnderflow.value = hasUnderflow(target);
    }
  }

  return {
    bodyUnderflow,
    isBusyNow,
    requestDismiss,
    onSubmit,
    onClose,
    onPointerDown,
    onClick,
    onCancel,
    onKeydown,
    onBodyScroll,
  };
}
