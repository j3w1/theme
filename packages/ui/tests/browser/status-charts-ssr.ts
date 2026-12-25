import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Gauge, J3Latency, J3Provider, J3StackBar } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-status-charts" }, [
      h(J3StackBar, {
        id: "ssr-sb-populated",
        label: "Capacity",
        items: [
          { label: "Photos", value: 48 },
          { label: "Logs", value: 26 },
          { label: "Cache", value: 16 },
          { label: "Free", value: 10 },
        ],
      }),
      h(J3StackBar, { id: "ssr-sb-empty", label: "Capacity", items: [] }),
      h(J3Gauge, {
        id: "ssr-gauge-ahead",
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        max: 100,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      }),
      h(J3Latency, {
        id: "ssr-latency",
        label: "Sync API",
        value: 148,
        max: 500,
        items: [122, 135, 181, 115, 152, 142, 148],
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "status-charts-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
