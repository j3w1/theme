import { createSSRApp, h, provide } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3ShortcutsDialog } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const App = {
  setup() {
    provide("j3-specimen", true);
    return () => h(J3Provider, null, () => [
      h(J3ShortcutsDialog, {
        id: "ssr-grouped", open: true, title: "Shortcuts",
        items: [{ label: "Search", keys: ["/"] }, { label: "Save", keys: ["Ctrl", "S"] }, { label: "Dismiss", keys: ["Esc"] }],
      }),
      h(J3ShortcutsDialog, { id: "ssr-filtered", open: true, title: "Shortcuts · “save”", items: [{ label: "Save", keys: ["Ctrl", "S"] }] }),
    ]);
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "shortcuts-dialog-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
