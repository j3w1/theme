import { getCurrentInstance, onBeforeUnmount, onMounted, type AppContext } from "vue";
import { topModal } from "./interaction";

// v1.38 copy-live.js: one polite live region per app, shared by J3CopyButton, J3Code and J3Prose. No component draws it,
// so a message outlives the button that caused it (#403). It exists from the first mount, so its text changes in place,
// and goes once the last user has left and the last message has had time to be read.
interface Region {
  /** The mounted controls, by uid: a control can unmount without ever having mounted (a left Suspense branch). */
  users: Set<number>;
  node?: HTMLElement;
  frame: number;
  /** True from an announcement until its message has been there long enough to be read. */
  reading: boolean;
  timer?: ReturnType<typeof setTimeout>;
  stopTracking?: () => void;
}
const READ_MS = 1000;
const regions = new WeakMap<AppContext, Region>();

function drawRegion(doc: Document) {
  const node = doc.createElement("div");
  node.className = "j3-copy-button-live";
  node.setAttribute("role", "status");
  node.setAttribute("aria-live", "polite");
  node.setAttribute("aria-atomic", "true");
  return doc.body.appendChild(node);
}

function clearUnused(region: Region) {
  if (region.users.size || region.reading) return;
  region.stopTracking?.();
  region.stopTracking = undefined;
  region.node?.remove();
  region.node = undefined;
}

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
    const parent = target ?? doc.body;
    if (region.node && region.node.parentNode !== parent) parent.append(region.node);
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
  const region = regions.get(appContext) ?? { users: new Set<number>(), frame: 0, reading: false };
  regions.set(appContext, region);
  onMounted(() => {
    region.users.add(uid);
    region.node ??= drawRegion(document);
  });
  onBeforeUnmount(() => {
    if (region.users.delete(uid)) clearUnused(region);
  });

  function announce(source: HTMLElement, message: string) {
    trackTarget(region, source);
    cancelAnimationFrame(region.frame);
    clearTimeout(region.timer);
    region.reading = true;
    // Clearing and refilling in separate frames makes consecutive identical results audible.
    if (region.node) region.node.textContent = "";
    region.frame = requestAnimationFrame(() => {
      if (region.node) region.node.textContent = message;
      // The time to read starts with the text: a page in the background holds the frame back.
      region.timer = setTimeout(() => {
        region.reading = false;
        clearUnused(region);
      }, READ_MS);
    });
  }
  return { announce };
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
