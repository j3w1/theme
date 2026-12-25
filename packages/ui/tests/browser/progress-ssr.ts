import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3LoadingIndicator,
  J3Progress,
  J3Provider,
  J3RouteProgress,
  J3Skeleton,
} from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-progress-row" }, [
      h(J3Skeleton, { id: "ssr-skel", lines: 3, avatar: true }),
      h(J3LoadingIndicator, { id: "ssr-load", label: "Checking status" }),
      h(J3Progress, { id: "ssr-prog", caption: "Packing", value: 68 }),
      h(J3RouteProgress, { id: "ssr-route", inline: true, loading: true, label: "Opening route" }),
    ]),
  );

const host = document.body.appendChild(document.createElement("section"));
host.id = "progress-ssr";
document.getElementById("app")?.setAttribute("hidden", "");
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
