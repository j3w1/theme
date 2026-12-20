import { getCurrentInstance, onBeforeUnmount, onMounted, reactive, shallowReactive, type AppContext } from "vue";

// v1.38 copy-live.js: one mounted owner per app. The next button takes over with the same text.
// Register only on mount so the server and the hydrating client both start without a Teleport.
function createRegion() {
  return shallowReactive({
    owners: reactive<number[]>([]), target: null as Element | null, message: "", frame: 0,
    stopTracking: undefined as (() => void) | undefined,
  });
}
const regions = new WeakMap<AppContext, ReturnType<typeof createRegion>>();

const activeOverlay = ":is(dialog:modal, [popover]:popover-open)";

function trackTarget(region: ReturnType<typeof createRegion>, source: HTMLElement) {
  const body = source.ownerDocument.body;
  // Keep the enclosing destinations even if Vue removes the entire inner subtree.
  const overlays: Element[] = [];
  for (let el = source.closest(activeOverlay); el; el = el.parentElement?.closest(activeOverlay) ?? null) {
    overlays.push(el);
  }

  function move() {
    region.stopTracking?.();
    region.stopTracking = undefined;
    const target = overlays.find(el => el.isConnected && el.matches(activeOverlay));
    region.target = target ?? body;
    if (!target) return;
    overlays.splice(0, overlays.indexOf(target) + 1);

    const check = () => {
      if (!target.isConnected || !target.matches(activeOverlay)) move();
    };
    // Removal need not fire close/toggle. Watch only the links to this target.
    const observer = new MutationObserver(check);
    for (let parent = target.parentElement; parent; parent = parent.parentElement) {
      observer.observe(parent, { childList: true });
    }
    observer.observe(target, { attributeFilter: ["open", "popover"] });
    target.addEventListener("toggle", check);
    target.addEventListener("close", check);
    region.stopTracking = () => {
      observer.disconnect();
      target.removeEventListener("toggle", check);
      target.removeEventListener("close", check);
    };
  }
  move();
}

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
      region.stopTracking?.();
      region.stopTracking = undefined;
      region.message = "";
      region.target = null;
    }
  });

  function announce(source: HTMLElement, message: string) {
    trackTarget(region, source);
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
