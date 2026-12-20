import { nextTick, onBeforeUnmount, ref, watch, type Ref } from "vue";
import { returnFocus } from "./interaction";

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

interface ScrollLockRecord {
  holders: Set<HTMLElement>;
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyOverscroll: string;
  bodyPaddingRight: string;
}

const scrollLocks = new WeakMap<Document, ScrollLockRecord>();

export function lockModalScroll(doc: Document, holder: HTMLElement): void {
  let record = scrollLocks.get(doc);
  if (!record) {
    const html = doc.documentElement;
    const body = doc.body;
    const view = doc.defaultView;
    const scrollbarWidth = Math.max(0, (view?.innerWidth ?? 0) - html.clientWidth);
    record = {
      holders: new Set(),
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
      bodyPaddingRight: body.style.paddingRight,
    };
    scrollLocks.set(doc, record);
    if (scrollbarWidth > 0) {
      const current = view ? parseFloat(view.getComputedStyle(body).paddingRight) || 0 : 0;
      body.style.paddingRight = `${current + scrollbarWidth}px`;
    }
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
  }
  record.holders.add(holder);
}

export function unlockModalScroll(doc: Document, holder: HTMLElement): void {
  const record = scrollLocks.get(doc);
  if (!record) return;
  record.holders.delete(holder);
  if (record.holders.size > 0) return;
  scrollLocks.delete(doc);
  const html = doc.documentElement;
  const body = doc.body;
  html.style.overflow = record.htmlOverflow;
  html.style.overscrollBehavior = record.htmlOverscroll;
  body.style.overflow = record.bodyOverflow;
  body.style.overscrollBehavior = record.bodyOverscroll;
  body.style.paddingRight = record.bodyPaddingRight;
}

export function bindModalViewport(el: HTMLElement): () => void {
  if (typeof window === "undefined") return () => {};
  const view = window.visualViewport;
  const update = () => {
    if (view && view.scale > 1.02) return;
    const height = Math.round(view?.height ?? window.innerHeight);
    el.style.setProperty("--_j3-view-height", `${height}px`);
    el.style.setProperty("--_j3-view-top", `${view?.offsetTop ?? 0}px`);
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

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

export function modalFocusables(root: HTMLElement): HTMLElement[] {
  const view = root.ownerDocument.defaultView;
  const hasLayout = root.getClientRects().length > 0;
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter((node) => {
    if (node.tabIndex < 0) return false;
    if (node.closest("[inert], [hidden]")) return false;
    if (hasLayout) return node.getClientRects().length > 0;
    const style = view?.getComputedStyle(node);
    return !style || (style.display !== "none" && style.visibility !== "hidden");
  });
}

export function focusModalInitial(root: HTMLElement): void {
  const preferred = root.querySelector<HTMLElement>(
    '[data-initial]:not(:disabled), footer button:not(:disabled), input:not(:disabled):not([type="hidden"])',
  );
  const candidates = modalFocusables(root);
  const target = (preferred && candidates.includes(preferred) ? preferred : candidates[0]) ?? root;
  if (target === root && !root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

export function trapModalTab(event: KeyboardEvent, root: HTMLElement): void {
  if (event.key !== "Tab") return;
  const controls = modalFocusables(root);
  if (!controls.length) {
    event.preventDefault();
    root.focus({ preventScroll: true });
    return;
  }
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  const active = root.ownerDocument.activeElement;
  if (!root.contains(active) || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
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
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
        node.removeEventListener(type, end);
      }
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
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      node.addEventListener(type, end);
    }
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
  let lockedDoc: Document | null = null;
  let lockedEl: HTMLElement | null = null;
  let pointerStartedInside = false;
  let bodyResize: ResizeObserver | null = null;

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

  function measureUnderflow(): void {
    const el = options.surface.value;
    const viewport = el?.querySelector<HTMLElement>(".j3-dialog-body > .j3-scroll-area-viewport");
    if (!viewport) {
      bodyUnderflow.value = false;
      return;
    }
    bodyUnderflow.value = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop > 1;
  }

  function watchBodyUnderflow(): void {
    bodyResize?.disconnect();
    bodyResize = null;
    measureUnderflow();
    const el = options.surface.value;
    const viewport = el?.querySelector<HTMLElement>(".j3-dialog-body > .j3-scroll-area-viewport");
    const content = viewport?.firstElementChild as HTMLElement | null;
    if (!viewport || typeof ResizeObserver !== "function") return;
    bodyResize = new ResizeObserver(measureUnderflow);
    bodyResize.observe(viewport);
    if (content) bodyResize.observe(content);
  }

  function hideDialog(): void {
    bodyResize?.disconnect();
    bodyResize = null;
    bodyUnderflow.value = false;
    cleanupViewport?.();
    cleanupViewport = null;
    if (lockedDoc && lockedEl) {
      unlockModalScroll(lockedDoc, lockedEl);
      lockedDoc = null;
      lockedEl = null;
    }
    const el = options.surface.value as HTMLDialogElement | null;
    if (el && (el.open || el.hasAttribute("open"))) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
    }
    if (previousFocus) {
      const target = previousFocus;
      previousFocus = null;
      returnFocus(target);
    }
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
      if (typeof document !== "undefined") {
        previousFocus = document.activeElement as HTMLElement | null;
      }
      await nextTick();
      const el = options.surface.value as HTMLDialogElement | null;
      if (!options.open() || !el) return;
      if (!el.open && !el.hasAttribute("open")) {
        if (typeof el.showModal === "function") el.showModal();
        else el.setAttribute("open", "");
      }
      lockedDoc = el.ownerDocument;
      lockedEl = el;
      lockModalScroll(lockedDoc, lockedEl);
      cleanupViewport = bindModalViewport(el);
      focusModalInitial(el);
      watchBodyUnderflow();
    },
    { immediate: true, flush: "post" },
  );

  onBeforeUnmount(() => {
    hideDialog();
  });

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
    requestDismiss("escape");
  }

  function onKeydown(event: KeyboardEvent): void {
    if (options.specimen || event.isComposing) return;
    if (event.key === "Escape" && !event.defaultPrevented) {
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
    if (
      !target ||
      !target.classList.contains("j3-scroll-area-viewport") ||
      !target.parentElement?.classList.contains("j3-dialog-body")
    ) {
      return;
    }
    bodyUnderflow.value = target.scrollHeight - target.clientHeight - target.scrollTop > 1;
  }

  return {
    bodyUnderflow,
    isBusyNow,
    requestDismiss,
    onPointerDown,
    onClick,
    onCancel,
    onKeydown,
    onBodyScroll,
  };
}
