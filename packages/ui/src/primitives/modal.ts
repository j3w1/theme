import { nextTick, onActivated, onBeforeUnmount, onDeactivated, ref, watch, type Ref } from "vue";
import { composedParent, containsLayerNode, pushOverlayLayer, returnFocus, shadowHost, type OverlayLayerHandle } from "./interaction";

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

type SavedProp = [string, string, string];

interface ScrollLockRecord {
  holders: Set<HTMLElement>;
  saved: Array<[CSSStyleDeclaration, SavedProp, SavedProp, SavedProp]>;
  bodyPaddingRight: SavedProp;
}

const scrollLocks = new WeakMap<Document, ScrollLockRecord>();
const LOCK_PROPS = [
  ["overflow", "hidden"],
  ["overscroll-behavior", "none"],
] as const;

const readProp = (s: CSSStyleDeclaration, p: string): SavedProp => [p, s.getPropertyValue(p), s.getPropertyPriority(p)];
const writeProp = (s: CSSStyleDeclaration, [p, v, pr]: SavedProp): void => {
  if (v) s.setProperty(p, v, pr);
  else s.removeProperty(p);
};

export function lockModalScroll(doc: Document, holder: HTMLElement): void {
  let record = scrollLocks.get(doc);
  if (!record) {
    const { documentElement: html, body, defaultView: view } = doc;
    const scrollbarWidth = Math.max(0, (view?.innerWidth ?? 0) - html.clientWidth);
    const styles = [html.style, body.style];
    const saved: ScrollLockRecord["saved"] = [];
    const bodyPaddingRight = readProp(body.style, "padding-right");
    for (const s of styles) {
      for (const [p] of LOCK_PROPS) saved.push([s, readProp(s, p), readProp(s, `${p}-x`), readProp(s, `${p}-y`)]);
    }
    record = { holders: new Set(), saved, bodyPaddingRight };
    scrollLocks.set(doc, record);
    if (scrollbarWidth > 0) {
      const current = view ? parseFloat(view.getComputedStyle(body).paddingRight) || 0 : 0;
      body.style.setProperty("padding-right", `${current + scrollbarWidth}px`, "important");
    }
    for (const s of styles) {
      for (const [p, v] of LOCK_PROPS) s.setProperty(p, v, "important");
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
  for (const [s, sh, x, y] of record.saved) {
    s.removeProperty(sh[0]);
    if (sh[1] && x[1] === y[1] && x[2] === y[2]) writeProp(s, sh);
    else if (x[1] || y[1]) {
      writeProp(s, x);
      writeProp(s, y);
    } else writeProp(s, sh);
  }
  writeProp(doc.body.style, record.bodyPaddingRight);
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
  for (let cur: HTMLElement | null = node; cur && cur !== root; cur = composedParent(cur) as HTMLElement | null) {
    const parent: HTMLElement | null = cur.parentElement;
    if (
      cur.hasAttribute("inert") ||
      cur.hasAttribute("hidden") ||
      (parent?.tagName === "DETAILS" && !parent.hasAttribute("open") && cur !== parent.querySelector(":scope > summary"))
    ) {
      return true;
    }
    if (!hasLayout) {
      const s = view?.getComputedStyle(cur);
      if (s && (s.display === "none" || s.visibility === "hidden")) return true;
    }
  }
  return hasLayout && (node.getClientRects().length === 0 || view?.getComputedStyle(node).visibility === "hidden");
}

const TAB_TAGS = /^(BUTTON|INPUT|SELECT|TEXTAREA|IFRAME|OBJECT|EMBED)$/;
const DRAG_END_EVENTS = ["pointerup", "pointercancel", "lostpointercapture"] as const;

function sequentialTabOrder(
  node: HTMLElement,
  root: HTMLElement,
  hasLayout: boolean,
  view: Window | null,
): number {
  const tag = node.tagName;
  if (node.matches(":disabled") || (tag === "INPUT" && (node as HTMLInputElement).type === "hidden")) return -1;

  const rawTabIndex = node.getAttribute("tabindex");
  if (rawTabIndex !== null) {
    const parsed = parseInt(rawTabIndex, 10);
    if (!isNaN(parsed)) return parsed < 0 ? -1 : parsed;
  }

  // Named radio groups are keyed by (form owner, name) within one tree: when one is checked, only it is a sequential tab stop.
  if (tag === "INPUT" && (node as HTMLInputElement).type === "radio") {
    const radio = node as HTMLInputElement;
    if (radio.name && !radio.checked) {
      const tree = radio.getRootNode() as ParentNode & Node;
      for (const c of (tree === root.getRootNode() ? root : tree).querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')) {
        if (c !== radio && c.name === radio.name && c.form === radio.form && !c.matches(":disabled") && !isHiddenInAncestry(c, root, hasLayout, view)) {
          return -1;
        }
      }
    }
    return 0;
  }

  if (
    TAB_TAGS.test(tag) ||
    (/^A(REA)?$/.test(tag) && node.hasAttribute("href")) ||
    (/^(AUDIO|VIDEO)$/.test(tag) && node.hasAttribute("controls")) ||
    (tag === "SUMMARY" && node.parentElement?.tagName === "DETAILS" && node === node.parentElement.querySelector(":scope > summary")) ||
    (tag === "DETAILS" && !node.querySelector(":scope > summary")) ||
    isEditableHost(node)
  ) {
    return 0;
  }
  return node.tabIndex >= 0 && !(node.isContentEditable && node.parentElement?.isContentEditable) ? node.tabIndex : -1;
}

// Not node.children: a form field named "children" replaces that property on its form.
function childElements(node: ParentNode): HTMLElement[] {
  const list: HTMLElement[] = [];
  for (let child = node.firstElementChild; child; child = child.nextElementSibling) list.push(child as HTMLElement);
  return list;
}

/**
 * Every element under root in rendered order, and its tab stops in the browser's order. Open shadow roots and their
 * slots are tab scopes: a positive tabindex counts only within its scope, the scope sits where its host or slot does,
 * and tabindex="-1" on the host or slot takes the whole scope out.
 */
function walkModal(root: HTMLElement): { all: HTMLElement[]; stops: HTMLElement[] } {
  const view = root.ownerDocument.defaultView;
  const hasLayout = root.getClientRects().length > 0;
  const all: HTMLElement[] = [];
  const scope = (children: readonly HTMLElement[]): HTMLElement[] => {
    const found: Array<[HTMLElement[], number]> = [];
    const visit = (el: HTMLElement): void => {
      all.push(el);
      const order = sequentialTabOrder(el, root, hasLayout, view);
      const shadow = el.shadowRoot;
      const slot = el.tagName === "SLOT" && shadowHost(el) ? el as HTMLSlotElement : null;
      const own = order < 0 || shadow?.delegatesFocus || isHiddenInAncestry(el, root, hasLayout, view) ? [] : [el];
      if (!shadow && !slot) {
        if (own.length) found.push([own, order || Infinity]);
        childElements(el).forEach(visit);
        return;
      }
      const slotted = slot?.assignedElements() as HTMLElement[] | undefined;
      const inner = scope(slotted?.length ? slotted : childElements(shadow ?? el));
      const index = parseInt(el.getAttribute("tabindex") ?? "", 10) || 0;
      if (index >= 0) found.push([[...own, ...inner], index || Infinity]);
    };
    children.forEach(visit);
    // Equal orders keep rendered order: the sort is stable, and Infinity - Infinity (NaN) counts as equal.
    return found.sort((a, b) => a[1] - b[1] || 0).flatMap((entry) => entry[0]);
  };
  const stops = scope(childElements(root));
  return { all, stops };
}

export function modalFocusables(root: HTMLElement): HTMLElement[] {
  return walkModal(root).stops;
}

const NO_SCROLL = { preventScroll: true } as const;

export function focusModalInitial(root: HTMLElement): void {
  const preferred = root.querySelector<HTMLElement>(
    '[data-initial]:not(:disabled), footer button:not(:disabled), input:not(:disabled):not([type="hidden"])',
  );
  const candidates = modalFocusables(root);
  const target = (preferred && (candidates.includes(preferred) || preferred.shadowRoot?.delegatesFocus) ? preferred : candidates[0]) ?? root;
  if (target === root && !root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
  target.focus(NO_SCROLL);
}

export function trapModalTab(event: KeyboardEvent, root: HTMLElement): void {
  if (event.key !== "Tab") return;
  const { all, stops: controls } = walkModal(root);
  if (!controls.length) {
    event.preventDefault();
    root.focus(NO_SCROLL);
    return;
  }
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  // The document reports only the host of a focused shadow element, so look inside open roots.
  let active = root.ownerDocument.activeElement as HTMLElement | null;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement as HTMLElement;
  const wrap = () => {
    event.preventDefault();
    (event.shiftKey ? last : first).focus(NO_SCROLL);
  };
  if (!active || !containsLayerNode(root, active) || active === root || active === (event.shiftKey ? first : last)) {
    wrap();
    return;
  }
  // If focus sits on a non-tab-stop inside root (e.g. tabindex="-1") with no tab stop further in that direction, wrap.
  if (!controls.includes(active)) {
    const at = all.indexOf(active);
    const ahead = new Set(event.shiftKey ? all.slice(0, at) : all.slice(at + 1));
    if (!controls.some((ctrl) => ahead.has(ctrl))) wrap();
  }
}

export interface DragHandlers {
  move?: (event: PointerEvent) => void;
  commit?: (event: PointerEvent | null) => void;
  restore?: () => void;
  finish?: (reason: "commit" | "cancel" | "lost") => void;
}

/** One pointer-captured drag transaction at a time (v1.38 drag.js). Escape cancels and restores. */
export function useDrag() {
  let endActive: ((event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void) | null = null;
  onBeforeUnmount(() => endActive?.(null, "lost"));

  function onEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !endActive) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    endActive(null, "cancel");
  }

  return (event: PointerEvent, handlers: DragHandlers): boolean => {
    const node = event.currentTarget as HTMLElement | null;
    if (event.button !== 0 || endActive || !node) return false;
    const id = event.pointerId;
    try { node.setPointerCapture?.(id); } catch { /* synthetic tests */ }
    const track = (ev: PointerEvent) => { if (ev.pointerId === id) handlers.move?.(ev); };
    const end = (ev: PointerEvent | null, forced?: "commit" | "cancel" | "lost") => {
      if (endActive !== end || (ev && ev.pointerId !== id)) return;
      endActive = null;
      node.removeEventListener("pointermove", track);
      for (const type of DRAG_END_EVENTS) node.removeEventListener(type, end);
      if (typeof window !== "undefined") window.removeEventListener("keydown", onEscape, true);
      try { if (node.hasPointerCapture?.(id)) node.releasePointerCapture?.(id); } catch { /* already lost */ }
      const result: "commit" | "cancel" | "lost" =
        forced ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") handlers.commit?.(ev);
      if (result === "cancel") handlers.restore?.();
      handlers.finish?.(result);
    };
    endActive = end;
    node.addEventListener("pointermove", track);
    for (const type of DRAG_END_EVENTS) node.addEventListener(type, end);
    if (typeof window !== "undefined") window.addEventListener("keydown", onEscape, true);
    return true;
  };
}

/**
 * The backdrop rule every modal shares: a click dismisses only when it lands on the dialog itself and its press did not
 * begin inside, so a text selection dragged out of the frame keeps the dialog open.
 */
export function useBackdropPress(surface: Readonly<Ref<HTMLElement | null>>) {
  let startedInside = false;
  return {
    onPointerdown(event: PointerEvent): void {
      startedInside = event.target !== surface.value;
    },
    /** Ask once per click: the answer also ends the press. */
    isBackdropClick(event: MouseEvent): boolean {
      const inside = startedInside;
      startedInside = false;
      return !inside && event.target === surface.value;
    },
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
  const backdrop = useBackdropPress(options.surface);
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

  const isLive = () => !deactivated && !unmounted;
  const isNativeOpen = (el: HTMLDialogElement | null) => Boolean(el && (el.open || el.hasAttribute("open")));

  function hideDialog(restoreFocus = true): void {
    cleanupOpenState(restoreFocus);
    const el = options.surface.value as HTMLDialogElement | null;
    if (isNativeOpen(el)) {
      if (typeof el!.close === "function") el!.close();
      else el!.removeAttribute("open");
    }
  }

  function openNativeTopLayer(el: HTMLDialogElement): void {
    if (!isNativeOpen(el)) {
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    }
    overlayHandle?.remove();
    overlayHandle = pushOverlayLayer(options.surface, undefined, true);
  }

  async function showDialog(): Promise<void> {
    if (options.specimen || !isLive()) return;
    if (typeof document !== "undefined") previousFocus = document.activeElement as HTMLElement | null;
    await nextTick();
    const el = options.surface.value as HTMLDialogElement | null;
    if (!options.open() || !isLive() || !el?.isConnected) return;
    openNativeTopLayer(el);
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
      if (!yes) hideDialog();
      else await showDialog();
    },
    { immediate: true, flush: "post" },
  );

  onDeactivated(() => {
    deactivated = true;
    hideDialog(false);
  });

  onActivated(() => {
    deactivated = false;
    if (options.open()) void showDialog();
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
    if (isNativeOpen(el)) return;
    if (isLive() && options.open() && isBusyNow()) {
      if (el?.isConnected) {
        openNativeTopLayer(el);
        if (!el.contains(el.ownerDocument.activeElement)) focusModalInitial(el);
      }
      return;
    }
    cleanupOpenState(isLive());
    if (isLive() && options.open()) options.emitClose();
  }

  function onClick(event: MouseEvent): void {
    if (backdrop.isBackdropClick(event)) requestDismiss("backdrop");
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
    // Something inside may use Tab itself, such as the cells of a spreadsheet.
    if (event.key === "Tab" && el && !event.defaultPrevented) {
      // An open dialog inside this one, such as J3Code's full screen, keeps its own focus.
      const inner = (event.target as Element | null)?.closest?.("dialog[open]");
      if (inner && inner !== el && el.contains(inner)) return;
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
    onBodyScroll,
    rootHandlers: {
      onSubmitCapture: onSubmit,
      onClose,
      onPointerdown: backdrop.onPointerdown,
      onClick,
      onCancel,
      onKeydown,
    },
  };
}
