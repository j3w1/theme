import { getCurrentInstance, onBeforeUnmount, onMounted, type AppContext } from "vue";
import { topModal } from "./interaction";

// v1.38 copy-live.js: one polite live region per app, shared by J3CopyButton, J3Code, J3Prose and J3Switch. No component
// draws it, so a message outlives the button that caused it (#403) and a switch keeps its one root (#236). It exists from the first mount, so its text changes in place,
// and goes once the last user has left and the last message has had time to be read.
interface Region {
  /** The mounted controls, by uid: a control can unmount without ever having mounted (a left Suspense branch). */
  users: Set<number>;
  node?: HTMLElement;
  /** The control whose message it holds or is about to. */
  owner?: number;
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
  node.className = "j3-live-status";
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

export function useLiveStatus() {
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

  /** frames: how many to wait before the text. Two let a region drawn or moved just now reach the reader empty first. */
  function announce(source: HTMLElement, message: string, frames = 1) {
    trackTarget(region, source);
    cancelAnimationFrame(region.frame);
    clearTimeout(region.timer);
    region.reading = true;
    region.owner = uid;
    // Clearing and refilling in separate frames makes consecutive identical results audible.
    if (region.node) region.node.textContent = "";
    const fill = () => {
      if (--frames > 0) {
        region.frame = requestAnimationFrame(fill);
        return;
      }
      if (region.node) region.node.textContent = message;
      // The time to read starts with the text: a page in the background holds the frame back.
      region.timer = setTimeout(() => {
        region.reading = false;
        clearUnused(region);
      }, READ_MS);
    };
    region.frame = requestAnimationFrame(fill);
  }

  /** Empties the region, unless another control has spoken since. */
  function clear() {
    if (region.owner !== uid) return;
    region.owner = undefined;
    region.reading = false;
    cancelAnimationFrame(region.frame);
    clearTimeout(region.timer);
    if (region.node) region.node.textContent = "";
    clearUnused(region);
  }
  return { announce, clear };
}
