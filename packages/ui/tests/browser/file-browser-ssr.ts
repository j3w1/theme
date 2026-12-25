import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3FileBrowser, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-fb-wrap", style: "display: grid; gap: 12px" }, [
          h(
            J3FileBrowser,
            {
              id: "ssr-fb-classic",
              items: [{ id: "tokens.css", label: "tokens.css" }],
              modelValue: "tokens.css",
              footer: "1 item",
            },
            { detail: () => "tokens.css · 18 KB" },
          ),
          h(J3FileBrowser, {
            id: "ssr-fb-explorer",
            explorer: true,
            tabs: [{ label: "Downloads", icon: "download" }],
            path: ["Downloads"],
            rows: [{ id: "a.md", name: "a.md", date: "Dec 12", type: "MD File", size: "12 KB", bytes: 12288, group: "Today", kind: "file" }],
            selected: "a.md",
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "file-browser-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
