import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Avatar, J3Badge, J3Chip, J3Popover, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const App = {
  setup() {
    const pressed = ref(false);
    const removed = ref(false);
    return () => h(J3Provider, null, () => h("div", { id: "ssr-labels-row" }, [
      h(J3Badge, { id: "ssr-badge", label: 24, tone: "ok" }),
      h(J3Chip, { id: "ssr-chip-toggle", label: "Forms", pressed: pressed.value, onClick: () => { pressed.value = !pressed.value; } }),
      !removed.value ? h(J3Chip, { id: "ssr-chip-rem", label: "Peru", removable: true, onRemove: () => { removed.value = true; } }) : null,
      h(J3Avatar, { id: "ssr-avatar", name: "Ana", size: 32, presence: "online" }),
      h(J3Avatar, { id: "ssr-avatar-broken", name: "Ada", src: "data:image/png;base64,invalid" }),
      h(J3Popover, { id: "ssr-popover", label: "Filters", count: 5 }, () => h("p", "Panel")),
    ]));
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "labels-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
