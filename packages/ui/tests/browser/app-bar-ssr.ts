import { createSSRApp, h, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3AppBar, J3Provider, J3RouteProgress, J3Tabs } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const App = {
  setup() {
    const selected = ref<string | number>("Work");
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-app-bar-wrap", style: "position: relative; width: 640px; max-width: 100%" }, [
          h(
            J3AppBar,
            { id: "ssr-app-bar", brand: "app", appVersion: "Dev v4.0" },
            {
              default: () =>
                h(J3Tabs, {
                  label: "Sections",
                  items: ["Work", "Logs"],
                  modelValue: selected.value,
                  "onUpdate:modelValue": (next: string | number) => { selected.value = next; },
                }),
            },
          ),
          h(J3RouteProgress, { inline: true, progress: 58, label: "Route" }),
          h("output", { id: "ssr-selected" }, String(selected.value)),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "app-bar-ssr";
const serverApp = createSSRApp(App).use(UI);
host.innerHTML = state.ssrHtml = await renderToString(serverApp);
state.hydrate = () => {
  const clientApp = createSSRApp(App).use(UI);
  clientApp.mount(host);
  state.ssrHydrated = true;
};
