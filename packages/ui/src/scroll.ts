import { h, render, type ObjectDirective } from "vue";
import ScrollOverlay from "./components/ScrollOverlay.vue";

const hosts = new WeakMap<HTMLElement, HTMLElement>();
const pending = new Set<HTMLElement>();

// Move every host, then read every layout, then write every style, so one batch
// forces layout once however many elements the patch touched.
function placePending() {
  const batch = [...pending];
  pending.clear();
  const measures: Array<() => (() => void) | undefined> = [];
  for (const host of batch) if (host.isConnected) host.dispatchEvent(new CustomEvent("j3-scroll-place", { detail: measures }));
  const writes = measures.map((measure) => measure());
  for (const write of writes) write?.();
}

/**
 * v-j3-scroll: the J3ScrollArea bar on an element that scrolls itself, with no
 * wrapper and no layout change. The axes follow the element's own overflow.
 * The native bar is hidden only once the directive has mounted, so a page
 * without JavaScript keeps the browser's bar; forced colours keep it too.
 */
export const vJ3Scroll: ObjectDirective<HTMLElement, void> = {
  mounted(el, binding) {
    if (hosts.has(el) || el === document.documentElement || el === document.body) return;
    const host = document.createElement("div");
    host.className = "j3-scroll-overlay";
    host.setAttribute("aria-hidden", "true");
    el.after(host);
    const vnode = h(ScrollOverlay, { target: el, host });
    vnode.appContext = binding.instance?.$.appContext ?? null;
    render(vnode, host);
    hosts.set(el, host);
  },
  // After a patch that moved or shifted the element, put its overlay back beside it and over it.
  // Every host patched in one flush is placed in one batch once the flush ends.
  updated(el) {
    const host = hosts.get(el);
    if (!host) return;
    if (!pending.size) queueMicrotask(placePending);
    pending.add(host);
  },
  // After the patch: during it Vue may use the host, the element's next sibling, as an insert anchor.
  unmounted(el) {
    const host = hosts.get(el);
    if (!host) return;
    hosts.delete(el);
    render(null, host);
    host.remove();
    el.classList.remove("j3-scroll");
  },
};
