import { onDeactivated, onMounted, watch, type Ref } from "vue";
import { pushOverlayLayer, returnFocus } from "./interaction";
import { lockModalScroll, trapModalTab, unlockModalScroll } from "./modal";

/**
 * In-place full screen for the document viewers (v1.38 documents.js useFocusTrap): the viewer keeps its element and
 * state while it covers the page. Tab stays inside, also in a dialog, the page behind does not scroll, Escape leaves
 * full screen unless a popup or dialog above it is open, and closing returns focus to the control that opened it. A
 * viewer hidden by KeepAlive leaves full screen, so the page shown next scrolls and tabs normally.
 */
export function useViewerFullscreen(
  active: Readonly<Ref<boolean>>,
  root: Readonly<Ref<HTMLElement | null>>,
  exit: () => void,
): void {
  onDeactivated(() => { if (active.value) exit(); });
  onMounted(() => watch([active, root], ([open, element], _, cleanup) => {
    if (!open || !element) return;
    const doc = element.ownerDocument;
    const opener = doc.activeElement as HTMLElement | null;
    const layer = pushOverlayLayer(root, undefined, true);
    const onKeydown = (event: KeyboardEvent) => {
      if (!layer.isTop() || event.defaultPrevented || event.isComposing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        exit();
      } else {
        trapModalTab(event, element);
      }
    };
    // A dialog around the viewer keeps Tab inside itself, so the viewer has to act before the event gets there.
    const onTab = (event: KeyboardEvent) => { if (event.key === "Tab") onKeydown(event); };
    element.addEventListener("keydown", onTab);
    doc.addEventListener("keydown", onKeydown);
    lockModalScroll(doc, element);
    if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
    element.focus({ preventScroll: true });
    cleanup(() => {
      element.removeEventListener("keydown", onTab);
      doc.removeEventListener("keydown", onKeydown);
      unlockModalScroll(doc, element);
      layer.remove();
      returnFocus(opener);
    });
  }, { immediate: true, flush: "post" }));
}
