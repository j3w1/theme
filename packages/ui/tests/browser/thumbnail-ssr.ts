import { createSSRApp, defineComponent, h, nextTick, onMounted, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Thumbnail } from "../../src/index";

// The test server answers 404 for this path. The PNG is thumbnail.ts's 160 x 80 grey image; the SVG is
// 0 wide, so its naturalWidth is 0 although it decodes.
const missing = "/tests/browser/missing-thumbnail.png";
const good = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAAAAAC7NiHoAAAATklEQVR42u3OMQEAAAwCIPsnM5YlduyABKTPRVBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUPDSAEmsEkp0Z+95AAAAAElFTkSuQmCC";
const svg = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" viewBox="0 0 4 3"><rect width="4" height="3" fill="gray"/></svg>');

const state = window as unknown as { ssrEvents: string[]; ssrSettled: Record<string, boolean>; ssrHydrating: boolean; ssrHydrated: boolean };
state.ssrEvents = [];
state.ssrSettled = {};
// Fails on the server, then the parent swaps in a good image as soon as it mounts.
// The same, one tick after mounting; and a failed thumbnail the parent removes one tick after mounting.
const swapped = ref(missing);
const swappedLater = ref(missing + "?later");
const removedLater = ref(true);
const Row = defineComponent({ setup() {
  onMounted(() => {
    if (!state.ssrHydrating) return;
    swapped.value = good;
    nextTick(() => { swappedLater.value = good; removedLater.value = false; });
  });
  return () => h("p", { id: "ssr-row" }, [
  h(J3Thumbnail, { id: "ssr-broken", src: missing, alt: "Lost scan", onError: () => state.ssrEvents.push("error:broken") }),
  h(J3Thumbnail, { id: "ssr-good", src: good, alt: "Receipt", onError: () => state.ssrEvents.push("error:good") }),
  h(J3Thumbnail, { id: "ssr-svg", src: svg, alt: "Plan", onError: () => state.ssrEvents.push("error:svg") }),
  h(J3Thumbnail, { id: "ssr-swap", src: swapped.value, alt: "Replaced scan", onError: () => state.ssrEvents.push("error:swap") }),
  h(J3Thumbnail, { id: "ssr-swap-later", src: swappedLater.value, alt: "Replaced later", onError: () => state.ssrEvents.push("error:swap-later") }),
  removedLater.value ? h(J3Thumbnail, { id: "ssr-removed", src: missing + "?removed", alt: "Removed scan", onError: () => state.ssrEvents.push("error:removed") }) : h("span", { id: "ssr-removed-gone" }),
  ]);
} });
const tree = () => h(Row);

const host = document.body.appendChild(document.createElement("section"));
host.id = "thumbnails-ssr";
host.innerHTML = await renderToString(createSSRApp(tree).use(UI));
// Let every server-rendered image load or fail natively before the app hydrates.
await Promise.all([...host.querySelectorAll("img")].map(img => img.complete ? Promise.resolve() : new Promise(done => {
  img.addEventListener("load", done, { once: true });
  img.addEventListener("error", done, { once: true });
})));
for (const img of host.querySelectorAll("img")) state.ssrSettled[img.closest("[id]")!.id] = img.complete;
state.ssrHydrating = true;
createSSRApp(tree).use(UI).mount(host);
state.ssrHydrated = true;
