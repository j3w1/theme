import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DocumentViewer, J3Provider } from "../../src/index";
import { EARLIER, PAGES } from "./document-viewer-pages";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  render: () =>
    h(J3Provider, null, () =>
      h("div", { style: "display: grid; gap: 12px" }, [
        h(J3DocumentViewer, { id: "ssr-ready", docId: "doc-ssr", title: "W12.pdf", pages: PAGES, comparePages: EARLIER }),
        h(J3DocumentViewer, { id: "ssr-loading", loading: true }),
        h(J3DocumentViewer, { id: "ssr-error", error: "PDF file stream interrupted." }),
        h(J3DocumentViewer, { id: "ssr-empty" }),
      ]),
    ),
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
