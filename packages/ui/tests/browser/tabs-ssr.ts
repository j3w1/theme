import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3Tabs } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const App = {
  setup() {
    const selected = ref<string | number>("Overview");
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-tabs-wrap" }, [
          h(J3Tabs, {
            id: "ssr-tabs",
            label: "Views",
            items: [
              { label: "Overview", icon: "forms", count: 3 },
              { label: "Review", disabled: true },
              { label: "Logs", count: 12 },
            ],
            modelValue: selected.value,
            "onUpdate:modelValue": (next: string | number) => {
              selected.value = next;
            },
          }),
          h("output", { id: "ssr-selected" }, String(selected.value)),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "tabs-ssr";
const serverApp = createSSRApp(App).use(UI);
host.innerHTML = state.ssrHtml = await renderToString(serverApp);
state.hydrate = () => {
  const clientApp = createSSRApp(App).use(UI);
  clientApp.mount(host);
  state.ssrHydrated = true;
};
