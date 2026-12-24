import { createSSRApp, defineComponent, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3ImageViewer, J3Lightbox, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; hydrate: () => void };
const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="48"><rect width="64" height="48"/></svg>')}`;
const items = [{ title: "Front", src, meta: { Format: "SVG" } }, { title: "Back", src: "javascript:alert(1)" }];

const Specimen = defineComponent(() => {
  provide("j3-specimen", true);
  return () => h(J3Lightbox, { id: "ssr-specimen", open: true, title: "Parcel preview", alt: "Parcel", src, index: 0, total: 2, zoomed: true });
});
const App = {
  render: () => h(J3Provider, null, () => [
    h(J3ImageViewer, { id: "ssr-gallery", items }),
    h(J3ImageViewer, { id: "ssr-refused", items, modelValue: 1 }),
    h(J3ImageViewer, { id: "ssr-loading", loading: true }),
    h(J3ImageViewer, { id: "ssr-error", error: "Image failed to decode." }),
    h(J3ImageViewer, { id: "ssr-empty" }),
    h(Specimen),
    h(J3Lightbox, { id: "ssr-closed", src }),
  ]),
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "image-viewer-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => { createSSRApp(App).use(UI).mount(host); };
