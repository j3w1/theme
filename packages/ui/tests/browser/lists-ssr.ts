import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3ActivityRow, J3Button, J3ListRow, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const App = {
  setup() {
    const active = ref(false);
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-lists-wrap" }, [
          h(J3ListRow, {
            id: "ssr-list-row",
            title: "Order R14",
            meta: "18 labels · Today",
            value: "$84",
            interactive: true,
            active: active.value,
            onSelect: () => {
              active.value = !active.value;
            },
          }),
          h(
            J3ActivityRow,
            {
              id: "ssr-activity-row",
              title: "Packing list",
              meta: "Last sync",
              time: "14:25",
              state: "failed",
            },
            {
              actions: () => h(J3Button, null, () => "Retry"),
            },
          ),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "lists-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
