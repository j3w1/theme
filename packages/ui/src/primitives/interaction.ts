import { computed, onMounted, toRaw, watch, type Ref } from "vue";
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
