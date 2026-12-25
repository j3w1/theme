import { computed, onMounted, toRaw, useId, watch, type Ref } from "vue";
import { useJ3Config } from "../config";

type Target = Readonly<Ref<HTMLElement | null | undefined>>;

export function useIcon(name: () => string) {
  const config = useJ3Config();
  return computed(() => {
    const icons = config.value.icons;
    const key = name();
    return icons && Object.hasOwn(icons, key) ? toRaw(icons[key]) : undefined;
  });
}

export function returnFocus(target: HTMLElement | null | undefined) {
  if (target?.isConnected && !target.matches(":disabled, [inert], [inert] *")) {
    target.focus({ preventScroll: true });
  }
}

// Anchored overlays and modal dialogs share one per-document stack so the topmost layer handles Escape first.
interface Layer { trigger: Target; panel: Target }
const layers = new WeakMap<Document, Layer[]>();
const emptyTarget: Target = { value: null } as Target;

export interface OverlayLayerHandle {
  isTop(): boolean;
  remove(): void;
}

/** The host of the shadow tree a node is in. Only fragments count: an image named "host" makes document.host that image. */
export function shadowHost(node: Element): Element | null {
  const root = node.getRootNode();
  return root.nodeType === 11 ? (root as ShadowRoot).host ?? null : null;
}

/** The parent as rendered: a slotted element sits in its slot, the top of a shadow root in its host. */
export function composedParent(node: Element): Element | null {
  return node.assignedSlot ?? node.parentElement ?? shadowHost(node);
}

// Walk outward from a registered panel or trigger. Its own ref gives us
// the host even for a closed root. We cannot discover unregistered layers
// or hidden slot assignments from outside a closed shadow tree.
export function containsLayerNode(panel: HTMLElement, node: Target["value"]) {
  let current: Element | null | undefined = node;
  while (current) {
    if (current === panel) return true;
    current = composedParent(current);
  }
  return false;
}

export function pushOverlayLayer(panel: Target, trigger: Target = emptyTarget, top = false): OverlayLayerHandle {
  const element = panel.value;
  if (!element) return { isTop: () => true, remove: () => {} };
  const doc = element.ownerDocument;
  const stack = layers.get(doc) ?? [];
  layers.set(doc, stack);
  const layer: Layer = { trigger, panel };
  if (top) {
    stack.push(layer);
  } else {
    // Vue mounts children first, including children teleported outside the panel.
    const child = stack.findIndex(other =>
      containsLayerNode(element, other.panel.value) || containsLayerNode(element, other.trigger.value),
    );
    stack.splice(child < 0 ? stack.length : child, 0, layer);
  }
  return {
    isTop: () => stack.at(-1) === layer,
    remove: () => {
      const index = stack.indexOf(layer);
      if (index >= 0) stack.splice(index, 1);
    },
  };
}

/**
 * The modal dialog that blocks the rest of the document, or null. Focus cannot sit outside it, so focus names it best;
 * then the kit's own stack; then the last open one in the page.
 */
export function topModal(doc: Document): Element | null {
  const modal = ":is(dialog:modal)";
  const focused = doc.activeElement?.closest(modal);
  if (focused) return focused;
  for (const layer of [...layers.get(doc) ?? []].reverse()) {
    const found = layer.panel.value?.isConnected && layer.panel.value.closest(modal);
    if (found) return found;
  }
  return [...doc.querySelectorAll(modal)].at(-1) ?? null;
}

function pressInside(path: EventTarget[], node: HTMLElement) {
  if (path.includes(node)) return true;
  // The document cannot distinguish presses within a closed host.
  // Keep the popup open when its panel or trigger is hidden by that boundary.
  // An iframe has its own ShadowRoot constructor. Follow the host without
  // comparing prototypes across windows, stopping at a document or fragment.
  let root = node.getRootNode() as Document | ShadowRoot;
  while (root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && "host" in root) {
    if (root.mode === "closed" && path.includes(root.host)) return true;
    root = root.host.getRootNode() as Document | ShadowRoot;
  }
  return false;
}

// trigger is everything that opens the overlay: a press on it is not outside. Escape returns focus to
// opener when one is given (a popup's anchor control inside a wider trigger), else to the trigger.
export function useOverlay(open: Readonly<Ref<boolean>>, trigger: Target, panel: Target, close: () => void, opener?: Target) {
  const id = useId();
  onMounted(() => watch([open, panel], ([visible, element], _, cleanup) => {
    if (!visible || !element) return;
    const doc = element.ownerDocument;
    const handle = pushOverlayLayer(panel, trigger);
    const escape = (event: KeyboardEvent) => {
      if (!handle.isTop() || event.defaultPrevented || event.isComposing || event.key !== "Escape") return;
      event.preventDefault();
      const target = (opener ?? trigger).value;
      const restore = hasFocusWithin(element);
      close();
      if (restore) returnFocus(target);
    };
    const outside = (event: PointerEvent) => {
      const path = event.composedPath();
      if (handle.isTop() && !pressInside(path, element) && (!trigger.value || !pressInside(path, trigger.value))) close();
    };
    doc.addEventListener("keydown", escape);
    doc.addEventListener("pointerdown", outside, true);
    cleanup(() => {
      handle.remove();
      doc.removeEventListener("keydown", escape);
      doc.removeEventListener("pointerdown", outside, true);
    });
  }, { immediate: true, flush: "post" }));
  return id;
}

// Native :active supplies the paint and click owns activation. The attribute
// only suppresses a touch press after a scroll or cancellation.
export function usePress(target: Target) {
  onMounted(() => watch(target, (element, _, cleanup) => {
    if (!element) return;
    let active: AbortController | undefined;
    const reset = () => {
      active?.abort();
      active = undefined;
      element.removeAttribute("data-j3-press-cancelled");
    };
    const start = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      reset();
      const doc = element.ownerDocument;
      active = new AbortController();
      const options = { capture: true, signal: active.signal };
      const cancel = () => {
        reset();
        element.setAttribute("data-j3-press-cancelled", "");
      };
      const end = (next: PointerEvent) => {
        if (next.pointerId !== event.pointerId) return;
        if (next.type === "pointerup") reset();
        else cancel();
      };
      doc.addEventListener("scroll", cancel, options);
      doc.defaultView?.addEventListener("blur", cancel, { signal: active.signal });
      for (const type of ["pointercancel", "pointerup", "lostpointercapture"] as const) {
        doc.addEventListener(type, end, options);
      }
    };
    element.addEventListener("pointerdown", start);
    element.addEventListener("keydown", reset);
    cleanup(() => {
      reset();
      element.removeEventListener("pointerdown", start);
      element.removeEventListener("keydown", reset);
    });
  }, { immediate: true }));
}

function hasFocusWithin(panel: HTMLElement) {
  const root = panel.getRootNode() as Document | ShadowRoot;
  if (panel.contains(root.activeElement) || panel.matches(":focus-within")) return true;
  // A native slot can project a focused control from the host's tree.
  // Check only this panel's assignments, not every child of the host.
  if (!("host" in root)) return false;
  const outer = root.host.getRootNode() as Document | ShadowRoot;
  const active = outer.activeElement;
  if (!active) return false;
  const slots = panel.getElementsByTagNameNS(panel.namespaceURI, "slot") as HTMLCollectionOf<HTMLSlotElement>;
  for (const slot of slots) {
    if (slot.assignedElements({ flatten: true }).some(node => node.contains(active))) return true;
  }
  return false;
}
