import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3Sparkline } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-sparklines" }, [
      h(J3Sparkline, {
        id: "ssr-spark-bar",
        label: "Orders",
        type: "bar",
        items: [4, 8, 6, 10, 13],
      }),
      h(J3Sparkline, {
        id: "ssr-spark-line",
        label: "Latency",
        items: [7, 11, 10, 6, 9],
      }),
      h(J3Sparkline, {
        id: "ssr-spark-single",
        label: "Single point",
        items: [42],
      }),
      h(J3Sparkline, { id: "ssr-spark-loading", label: "Loading", loading: true }),
      h(J3Sparkline, { id: "ssr-spark-empty", label: "Empty", items: [] }),
      h(J3Sparkline, { id: "ssr-spark-error", label: "Error", error: "Unavailable" }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "sparklines-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
