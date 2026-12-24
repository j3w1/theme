import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3ChatRow, J3Composer, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-chat-row-composer" }, [
      h(J3ChatRow, {
        id: "ssr-cr-unread",
        name: "Lin · Yiwu supplier",
        time: "10:31",
        preview: "今天可以发货。",
        unread: true,
        count: 2,
        pinned: true,
      }),
      h(J3ChatRow, {
        id: "ssr-cr-archived",
        archived: true,
        name: "Archived",
        unread: true,
        count: 6,
      }),
      h(J3Composer, {
        id: "ssr-cmp-empty",
        modelValue: "",
        emoji: true,
        attach: true,
        camera: true,
        voice: true,
      }),
      h(J3Composer, {
        id: "ssr-cmp-typing",
        modelValue: "Las cajas salen hoy.",
        state: "draft",
        emoji: true,
        attach: true,
        camera: true,
        voice: true,
      }),
    ]),
  );

const host = document.body.appendChild(document.createElement("section"));
host.id = "chat-row-ssr";
document.getElementById("app")?.setAttribute("hidden", "");
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
