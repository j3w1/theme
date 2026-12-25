import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider } from "../../src/index";
import { J3DocsSearch, J3PageActions, J3VersionSwitch } from "../../src/docs";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-docs-nav-wrap", style: "display: grid; gap: 12px" }, [
          h(J3DocsSearch, {
            id: "ssr-dn-search",
            title: "Search docs",
            items: [{ label: "Tokens", group: "Foundations" }],
          }),
          h(J3VersionSwitch, {
            id: "ssr-dn-version",
            label: "2.2",
            options: [
              { id: "current", label: "2.3 · current" },
              { id: "previous", label: "2.2 · archive" },
            ],
          }),
          h(J3PageActions, {
            id: "ssr-dn-actions",
            text: "# Welcome",
            editHref: "https://github.com/j3w1/theme/edit/v5/README.md",
            playground: "playground-j3status",
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "docs-nav-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
