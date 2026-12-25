import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Diagnostics, J3JsonViewer, J3LogViewer, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-runtime-tools-wrap", style: "display: grid; gap: 12px" }, [
          h(J3LogViewer, {
            id: "ssr-log-viewer",
            height: 104,
            follow: false,
            items: [
              { id: 1, level: "info", text: "19:01:12  Read design tokens" },
              { id: 2, level: "warning", text: "19:01:13  Source unavailable" },
              { id: 3, level: "error", text: "19:01:14  Missing metadata" },
            ],
          }),
          h(J3JsonViewer, {
            id: "ssr-json-viewer",
            label: "Manifest",
            value: { file: "draft", count: 2, active: true },
            expandDepth: 2,
            copyable: true,
          }),
          h(J3Diagnostics, {
            id: "ssr-diag-list",
            items: [
              { id: "e1", state: "error", message: "Missing label", file: "App.vue", line: 12 },
              { id: "w1", state: "warning", message: "Unused role", file: "Theme.vue", line: 8 },
            ],
          }),
          h(J3Diagnostics, {
            id: "ssr-diag-clean",
            items: [],
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "runtime-tools-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
