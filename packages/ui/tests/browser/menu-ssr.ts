import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Menu, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () => h(J3Provider, null, () => h(J3Menu, {
  id: "ssr-menu",
  label: "File",
  items: [
    { label: "Rename", value: "rename", icon: "edit", keys: ["F2"] },
    { divider: true },
    { label: "Paste", value: "paste", icon: "copy", keys: ["Ctrl", "V"], disabled: true },
  ],
}));

const host = document.body.appendChild(document.createElement("section"));
host.id = "menu-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
