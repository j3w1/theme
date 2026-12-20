import { getCurrentInstance, onBeforeUnmount, onMounted, reactive, shallowReactive, type AppContext } from "vue";

// v1.38 copy-live.js: one mounted owner per app. The next button takes over with the same text.
// Register only on mount so the server and the hydrating client both start without a Teleport.
function createRegion() {
  return shallowReactive({ owners: reactive<number[]>([]), target: null as Element | null, message: "", frame: 0 });
}
const regions = new WeakMap<AppContext, ReturnType<typeof createRegion>>();

export function useCopyStatus() {
  const { appContext, uid } = getCurrentInstance()!;
  const region = regions.get(appContext) ?? createRegion();
  regions.set(appContext, region);
  onMounted(() => {
    region.target ??= document.body;
    region.owners.push(uid);
  });
  onBeforeUnmount(() => {
    const index = region.owners.indexOf(uid);
    if (index >= 0) region.owners.splice(index, 1);
    if (!region.owners.length) {
      cancelAnimationFrame(region.frame);
      region.message = "";
      region.target = null;
    }
  });

  function announce(source: HTMLElement, message: string) {
    const dialog = source.closest("dialog[open]");
    const popover = source.closest("[popover]");
    region.target = (popover?.matches(":popover-open") && popover)
      || (dialog?.matches(":modal") && dialog) || source.ownerDocument.body;
    // Clearing and refilling in separate frames makes consecutive identical results audible.
    cancelAnimationFrame(region.frame);
    region.message = "";
    region.frame = requestAnimationFrame(() => { region.message = message; });
  }
  return { region, uid, announce };
}

// v1.38 copy-popup.js: only the most recent request in a document may change feedback.
// A scroll, resize or closing overlay can invalidate the anchor while a write is pending.
const requests = new WeakMap<Document, AbortController>();
export function beginCopy(source: HTMLElement) {
  const doc = source.ownerDocument;
  requests.get(doc)?.abort();
  const request = new AbortController();
  requests.set(doc, request);
  const cancel = () => request.abort();
  request.signal.addEventListener("abort", () => requests.delete(doc), { once: true });
  const options = { capture: true, passive: true, signal: request.signal };
  for (const target of [doc.defaultView, doc.defaultView?.visualViewport]) {
    target?.addEventListener("scroll", cancel, options);
    target?.addEventListener("resize", cancel, options);
  }
  source.closest("dialog")?.addEventListener("close", cancel, options);
  source.closest("[popover]")?.addEventListener("beforetoggle", cancel, options);
  return request;
}

export function copyHold(source: HTMLElement) {
  const duration = getComputedStyle(source).getPropertyValue("--v5-motion-copy-hold").trim();
  const match = /^(\d*\.?\d+)(ms|s)?$/i.exec(duration);
  return match ? Number(match[1]) * (match[2]?.toLowerCase() === "s" ? 1000 : 1) : 1200;
}
