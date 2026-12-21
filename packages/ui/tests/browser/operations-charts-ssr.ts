import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3Funnel,
  J3Gantt,
  J3Heatmap,
  J3MilestoneTrack,
  J3Provider,
  J3UptimeBar,
} from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-operations-charts" }, [
      h(J3Heatmap, {
        id: "ssr-hm",
        label: "Deploys",
        columns: 2,
        rowNames: ["Mon", "Tue"],
        items: [
          { label: "Mon 00:00", value: 4 },
          { label: "Tue 00:00", value: 9 },
          { label: "Mon 12:00", value: 18 },
          { label: "Tue 12:00", value: 11 },
        ],
      }),
      h(J3Funnel, {
        id: "ssr-fn",
        label: "Order pipeline",
        items: [
          { label: "Quoted", value: 240 },
          { label: "Delivered", value: 84 },
        ],
      }),
      h(J3Gantt, {
        id: "ssr-gn",
        label: "April schedule",
        today: 13,
        max: 30,
        items: [
          { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
          { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
        ],
      }),
      h(J3MilestoneTrack, {
        id: "ssr-mt",
        label: "Container route",
        items: [
          { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
          { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
        ],
      }),
      h(J3UptimeBar, {
        id: "ssr-ub",
        label: "Dispatch API",
        items: [
          { label: "Check 1", state: "up", value: 82 },
          { label: "Check 2", state: "degraded", value: 340 },
          { label: "Check 3", state: "down", value: 0 },
        ],
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "operations-charts-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
