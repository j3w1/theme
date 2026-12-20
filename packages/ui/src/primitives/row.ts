import { getCurrentInstance, onBeforeUnmount, onMounted, ref, type Ref, type VNode } from "vue";

// Shared list/row interaction primitives ported from v1.38 drag.js and mobile.js.

export interface J3DragCallbacks {
  move?: (event: PointerEvent) => void;
  commit?: (event?: PointerEvent) => void;
  restore?: () => void;
  finish?: (result: "commit" | "cancel" | "lost") => void;
}

export type J3DragCapture = (event: PointerEvent, callbacks: J3DragCallbacks) => boolean;

/** One pointer-capture drag transaction per pointer, with Escape cancellation and unmount cleanup. */
export function useDrag(): J3DragCapture {
  const active = new Map<number, (event: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => void>();

  function cancel(): void {
    for (const end of [...active.values()]) end(null, "cancel");
  }

  function onEscape(event: KeyboardEvent): void {
    if (event.key !== "Escape" || !active.size) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancel();
  }

  onBeforeUnmount(() => {
    for (const end of [...active.values()]) end(null, "lost");
  });

  return (event: PointerEvent, { move, commit, restore, finish }: J3DragCallbacks): boolean => {
    if (event.button !== 0 || active.has(event.pointerId)) return false;
    const node = event.currentTarget as HTMLElement | null;
    if (!node) return false;
    const id = event.pointerId;
    if (typeof node.setPointerCapture === "function") node.setPointerCapture(id);

    const track = (next: PointerEvent): void => {
      if (next.pointerId === id) move?.(next);
    };

    const end = (next: PointerEvent | null, reason?: "commit" | "cancel" | "lost"): void => {
      if (!active.has(id) || (next && next.pointerId !== id)) return;
      active.delete(id);
      node.removeEventListener("pointermove", track);
      node.removeEventListener("pointerup", onEnd);
      node.removeEventListener("pointercancel", onEnd);
      node.removeEventListener("lostpointercapture", onEnd);
      if (!active.size && typeof window !== "undefined") {
        window.removeEventListener("keydown", onEscape, true);
      }
      if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(id)) {
        node.releasePointerCapture(id);
      }
      const result: "commit" | "cancel" | "lost" =
        reason ?? (next?.type === "pointerup" ? "commit" : next?.type === "pointercancel" ? "cancel" : "lost");
      if (result === "commit") commit?.(next ?? undefined);
      if (result === "cancel") restore?.();
      finish?.(result);
    };

    const onEnd = (next: PointerEvent): void => end(next);

    active.set(id, end);
    node.addEventListener("pointermove", track);
    node.addEventListener("pointerup", onEnd);
    node.addEventListener("pointercancel", onEnd);
    node.addEventListener("lostpointercapture", onEnd);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", onEscape, true);
    }
    return true;
  };
}

const COARSE_QUERY = "(pointer: coarse)";

export interface J3RowActionsController {
  phone: Ref<boolean>;
  expanded: Ref<boolean>;
  onTouchstart: (event: TouchEvent) => void;
  onTouchend: (event: TouchEvent) => void;
  onTouchcancel: () => void;
  toggle: () => void;
  collapse: () => void;
}

/** SSR-safe coarse-pointer row-actions swipe & toggle controller (v1.38 mobile.js useRowActions). */
export function useRowActions(): J3RowActionsController {
  const phone = ref(false);
  const expanded = ref(false);
  let touchId: number | null = null;
  let startX = 0;
  let startY = 0;
  let media: MediaQueryList | null = null;

  const detachWindowTouch = (): void => {
    if (typeof window !== "undefined") {
      window.removeEventListener("touchstart", onWindowTouchstart, true);
    }
  };

  const onWindowTouchstart = (): void => {
    touchId = null;
    detachWindowTouch();
  };

  const refresh = (): void => {
    phone.value = Boolean(media?.matches);
    if (!phone.value) {
      expanded.value = false;
      touchId = null;
      detachWindowTouch();
    }
  };

  onMounted(() => {
    if (typeof matchMedia !== "function") return;
    media = matchMedia(COARSE_QUERY);
    refresh();
    media.addEventListener?.("change", refresh);
  });

  onBeforeUnmount(() => {
    media?.removeEventListener?.("change", refresh);
    detachWindowTouch();
  });

  const onTouchstart = (event: TouchEvent): void => {
    if (!phone.value || event.touches.length !== 1) {
      touchId = null;
      detachWindowTouch();
      return;
    }
    const finger = event.touches[0];
    touchId = finger.identifier;
    startX = finger.clientX;
    startY = finger.clientY;
    if (typeof window !== "undefined") {
      window.addEventListener("touchstart", onWindowTouchstart, { capture: true, passive: true });
    }
  };

  const onTouchcancel = (): void => {
    touchId = null;
    detachWindowTouch();
  };

  const onTouchend = (event: TouchEvent): void => {
    if (!phone.value || touchId === null) return;
    let finger: Touch | null = null;
    for (let i = 0; i < event.changedTouches.length; i += 1) {
      if (event.changedTouches[i].identifier === touchId) {
        finger = event.changedTouches[i];
        break;
      }
    }
    if (!finger) return;
    touchId = null;
    detachWindowTouch();
    if (event.touches.length > 0) return;
    const dx = finger.clientX - startX;
    const dy = finger.clientY - startY;
    const target = event.target as HTMLElement | null;
    if (target?.closest(".j3-row-more") && Math.hypot(dx, dy) < 8) {
      if (event.cancelable) {
        event.preventDefault();
        expanded.value = !expanded.value;
      }
      return;
    }
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (event.cancelable) event.preventDefault();
      expanded.value = dx < 0;
    }
  };

  const toggle = (): void => {
    expanded.value = !expanded.value;
  };

  const collapse = (): void => {
    expanded.value = false;
  };

  return { phone, expanded, onTouchstart, onTouchend, onTouchcancel, toggle, collapse };
}

function hasActivateProp(vnode: VNode | null | undefined): boolean {
  const handler = vnode?.props?.onActivate;
  return Array.isArray(handler) ? handler.length > 0 : typeof handler === "function";
}

/**
 * Reactively tracks whether an `activate` listener is bound on the current component instance,
 * including transitions between `undefined` and a function under a stable prop key set where
 * Vue's `shouldUpdateComponent` skips re-rendering and only reassigns `instance.vnode`.
 */
export function useHasActivateListener(): Ref<boolean> {
  const instance = getCurrentInstance();
  const active = ref(hasActivateProp(instance?.vnode));
  if (instance) {
    let current = instance.vnode;
    Object.defineProperty(instance, "vnode", {
      configurable: true,
      enumerable: true,
      get: () => current,
      set(next: VNode) {
        current = next;
        active.value = hasActivateProp(next);
      },
    });
  }
  return active;
}

/** Extracts display label from a list item (v1.38 parts.js label). */
export function listItemLabel(item: unknown): string {
  if (item !== null && typeof item === "object") {
    const record = item as Record<string, unknown>;
    if (record.label != null) return String(record.label);
    if (record.title != null) return String(record.title);
    if (record.name != null) return String(record.name);
  }
  return String(item ?? "");
}

/** Extracts namespaced stable key from a list item so numeric ids never collide with index fallbacks. */
export function listItemKey(item: unknown, index: number): string {
  if (item !== null && typeof item === "object") {
    const record = item as Record<string, unknown>;
    if (typeof record.id === "string" || typeof record.id === "number") return `id:${typeof record.id}:${record.id}`;
    if (typeof record.key === "string" || typeof record.key === "number") return `key:${typeof record.key}:${record.key}`;
  }
  return `idx:${index}`;
}
