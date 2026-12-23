import { getCurrentInstance, onBeforeUnmount, onMounted, reactive, shallowReactive, type AppContext } from "vue";
import { topModal } from "./interaction";

// v1.38 copy-live.js: one mounted owner per app. The next button takes over with the same text.
// Register only on mount so the server and the hydrating client both start without a Teleport.
function createRegion() {
  return shallowReactive({
    owners: reactive<number[]>([]), target: null as Element | null, message: "", pending: "", frame: 0,
    stopTracking: undefined as (() => void) | undefined,
    /** Says the message when the last button left before the message was filled in. */
    standing: undefined as HTMLElement | undefined,
    reading: undefined as ReturnType<typeof setTimeout> | undefined,
  });
}
type Region = ReturnType<typeof createRegion>;
/** Time a screen reader gets to pick up a message that no button renders. */
const READ_MS = 1000;

function fill(region: Region, message: string) {
  // Clearing and refilling in separate frames makes consecutive identical results audible.
  cancelAnimationFrame(region.frame);
  region.message = "";
  region.pending = message;
  region.frame = requestAnimationFrame(() => {
    region.frame = 0;
    region.message = message;
    if (!region.standing) return;
    region.standing.textContent = message;
    region.reading = setTimeout(() => { clear(region); }, READ_MS);
  });
}
function dropStanding(region: Region) {
  clearTimeout(region.reading);
  region.standing?.remove();
  region.standing = undefined;
}
function clear(region: Region) {
  cancelAnimationFrame(region.frame);
  region.frame = 0;
  dropStanding(region);
  region.stopTracking?.();
  region.stopTracking = undefined;
  region.message = "";
  region.target = null;
}
const regions = new WeakMap<AppContext, Region>();

const activeOverlay = ":is(dialog:modal, [popover]:popover-open)";

function trackTarget(region: Region, source: HTMLElement) {
  const doc = source.ownerDocument;
  // Keep the enclosing destinations even if Vue removes the entire inner subtree.
  const overlays: Element[] = [];
  for (let el = source.closest(activeOverlay); el; el = el.parentElement?.closest(activeOverlay) ?? null) {
    overlays.push(el);
  }

  function move() {
    region.stopTracking?.();
    region.stopTracking = undefined;
    // With no enclosing overlay left, a modal opened beside the source's may still block the page around it.
    const target = overlays.find(el => el.isConnected && el.matches(activeOverlay)) ?? topModal(doc);
    region.target = target ?? doc.body;
    if (region.standing) region.target.append(region.standing);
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
    // This button renders the region again, with the same text.
    dropStanding(region);
  });
  onBeforeUnmount(() => {
    const index = region.owners.indexOf(uid);
    if (index >= 0) region.owners.splice(index, 1);
    if (region.owners.length) return;
    if (!region.frame || !region.target) { clear(region); return; }
    // The region would go with this button before its message is filled in, so one of our own says it.
    const standing = region.target.ownerDocument.createElement("div");
    standing.className = "j3-copy-button-live";
    for (const [name, value] of [["role", "status"], ["aria-live", "polite"], ["aria-atomic", "true"]]) standing.setAttribute(name, value);
    region.standing = standing;
    region.target.append(standing);
    fill(region, region.pending);
  });

  function announce(source: HTMLElement, message: string) {
    trackTarget(region, source);
    fill(region, message);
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
