import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3TextViewer } from "../../src/index";

const state = window as unknown as { ssrHydrated: boolean; hydrate: () => void };
const long = Array.from({ length: 3000 }, (_, index) => `Line ${index + 1}`).join("\n");

const App = () => h(J3Provider, null, () => h("div", { style: "display: grid; gap: 12px" }, [
  h(J3TextViewer, { id: "ssr-text", title: "note.txt", text: "First\n\nThird" }),
  h(J3TextViewer, { id: "ssr-long", title: "long.txt", text: long }),
  h(J3TextViewer, { id: "ssr-loading", loading: true }),
  h(J3TextViewer, { id: "ssr-empty" }),
  h(J3TextViewer, { id: "ssr-error", error: "Unable to load text file." }),
]));

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "text-viewer-ssr";
host.innerHTML = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
