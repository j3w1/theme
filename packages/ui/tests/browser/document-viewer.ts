import { createApp, h } from "vue";
import UI, { J3DocumentViewer, J3Provider } from "../../src/index";
import { EARLIER, PAGES } from "./document-viewer-pages";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("main"));
target.id = "document-viewer-fixture";
target.style.cssText = "padding: 16px; max-width: 100%; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; max-width: 760px" }, [
      h(J3DocumentViewer, { id: "ready", docId: "doc-w12", title: "W12 · Commercial settlement pack.pdf", pages: PAGES, comparePages: EARLIER }),
      h(J3DocumentViewer, { id: "loading", title: "Loading.pdf", loading: true, style: "height: 160px" }),
      h(J3DocumentViewer, { id: "error", title: "Broken.pdf", error: "PDF file stream interrupted.", style: "height: 240px" }),
      h(J3DocumentViewer, { id: "empty", title: "Empty.pdf", pages: [], style: "height: 160px" }),
    ]),
  ),
)
  .use(UI)
  .mount(target);
