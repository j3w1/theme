import { getCurrentInstance, onBeforeUnmount, onMounted, ref, type Ref, type VNode } from "vue";

// Shared row interaction primitives ported from v1.38 mobile.js.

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

function hasListener(vnode: VNode | null | undefined, prop: string): boolean {
  return [prop, `${prop}Once`].some((key) => {
    const handler = vnode?.props?.[key];
    return Array.isArray(handler) ? handler.length > 0 : typeof handler === "function";
  });
}

/**
 * Reactively tracks whether a listener (`activate` unless `prop` names another, as "onEvidence"; `.once` counts) is
 * bound on the current component instance,
 * including transitions between `undefined` and a function under a stable prop key set where
 * Vue's `shouldUpdateComponent` skips re-rendering and only reassigns `instance.vnode`.
 */
export function useHasActivateListener(prop = "onActivate"): Ref<boolean> {
  const instance = getCurrentInstance();
  const active = ref(hasListener(instance?.vnode, prop));
  if (instance) {
    let current = instance.vnode;
    Object.defineProperty(instance, "vnode", {
      configurable: true,
      enumerable: true,
      get: () => current,
      set(next: VNode) {
        current = next;
        active.value = hasListener(next, prop);
      },
    });
  }
  return active;
}
