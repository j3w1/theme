import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3MessageBubble, J3MessageList, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-messages-row" }, [
      h(J3MessageBubble, { id: "ssr-mb", sender: "Ana", text: "Please confirm.", time: "15:20" }),
      h(J3MessageBubble, { id: "ssr-mb-own", text: "Confirmed.", own: true, state: "read", time: "15:21" }),
      h(J3MessageList, {
        id: "ssr-ml",
        messages: [
          { id: 1, day: "Dec 11", sender: "Ana", text: "First message.", time: "09:12" },
          { id: 2, day: "Dec 12", sender: "Lin", text: "Ships today.", time: "09:11" },
        ],
        unread: 2,
        unreadCount: 1,
        typing: "Lin",
        height: 180,
      }),
    ]),
  );

const host = document.body.appendChild(document.createElement("section"));
host.id = "messages-ssr";
document.getElementById("app")?.setAttribute("hidden", "");
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
