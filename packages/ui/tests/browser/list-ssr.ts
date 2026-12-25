import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3List, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    const items = ref([
      { id: "default", label: "default", meta: "the profile in use", active: true, interactive: true },
      { id: "extended", label: "extended", meta: "two more colours", interactive: true },
    ]);
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-list-wrap" }, [
          h(J3List, {
            id: "ssr-list",
            sortable: true,
            items: items.value,
            "onUpdate:items": (next: unknown[]) => {
              items.value = next as typeof items.value;
            },
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "list-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
