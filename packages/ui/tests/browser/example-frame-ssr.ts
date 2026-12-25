import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3Status } from "../../src/index";
import { J3ExampleFrame } from "../../src/docs";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const SAMPLE_CODE = '<J3Status state="ok" label="Delivered" />';

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-example-frame-wrap", style: "display: grid; gap: 12px" }, [
          h(
            J3ExampleFrame,
            {
              id: "ssr-ef-collapsed",
              code: SAMPLE_CODE,
              playground: "playground-j3status",
            },
            {
              default: () => h("div", [h(J3Status, { state: "ok", label: "Delivered" })]),
            },
          ),
          h(J3ExampleFrame, {
            id: "ssr-ef-expanded",
            code: SAMPLE_CODE,
            playground: "#playground-j3status",
            expanded: true,
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "example-frame-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
