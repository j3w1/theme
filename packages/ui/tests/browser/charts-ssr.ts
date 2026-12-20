import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Chart, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-charts" }, [
      h(J3Chart, {
        id: "ssr-chart-bar",
        label: "Daily orders",
        type: "bar",
        height: 130,
        items: [
          { label: "Mon", value: 14 },
          { label: "Tue", value: 27 },
          { label: "Wed", value: null },
        ],
      }),
      h(J3Chart, { id: "ssr-chart-loading", label: "Loading", loading: true }),
      h(J3Chart, { id: "ssr-chart-empty", label: "Empty", items: [] }),
      h(J3Chart, { id: "ssr-sparkline", label: "Latency", type: "sparkline", compact: true, items: [7, 11, 10, 6, 9] }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "charts-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
