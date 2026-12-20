import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3CommandPalette, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    provide("j3-specimen", true);
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-command-palette-host" }, [
          h(J3CommandPalette, {
            id: "ssr-cp-active",
            open: true,
            title: "Commands",
            items: [
              { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] },
            ],
          }),
          h(J3CommandPalette, {
            id: "ssr-cp-empty",
            open: true,
            title: "Commands",
            items: [],
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "command-palette-ssr";
const serverApp = createSSRApp(App).use(UI);
host.innerHTML = state.ssrHtml = await renderToString(serverApp);
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
