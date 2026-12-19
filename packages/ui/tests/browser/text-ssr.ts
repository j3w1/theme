import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3RelativeTime, J3Text } from "../../src/index";

// Server-rendered J3RelativeTime and J3Text, hydrated in the page. The spec moves the page clock between the server
// render and hydration, so a label read from the clock during either render would not match.
const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const time = Date.UTC(2025, 11, 31, 23, 57);
const tree = () => h("div", { id: "ssr-row" }, [
  h(J3RelativeTime, { id: "ssr-time", time }),
  h(J3Provider, { timeZone: "Asia/Shanghai" }, () => h(J3RelativeTime, { id: "ssr-time-zoned", time })),
  h(J3Text, { id: "ssr-text", kind: "small", tone: "ok", text: 1280 }),
]);
const host = document.body.appendChild(document.createElement("section"));
host.id = "text-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
