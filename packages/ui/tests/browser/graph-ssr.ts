import { createSSRApp } from "vue";
import UI from "../../src/index";
import { renderGraphSsr, tree } from "./graph-ssr-tree";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
  initialSsrHtml?: string;
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "graph-ssr";
host.innerHTML = state.ssrHtml = state.initialSsrHtml ?? await renderGraphSsr();
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
