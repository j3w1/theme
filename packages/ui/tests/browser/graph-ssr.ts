import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Graph, J3NodeChip, J3Provider, J3Status } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
  initialSsrHtml?: string;
};

export const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-graph-root" }, [
      h(
        "div",
        { id: "ssr-local-scope", style: { "--j3-local-dark": "#2a0a0a" } },
        h(J3Graph, {
          label: "Review handoffs",
          height: 300,
          layout: "fixed",
          nodes: [
            { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", time: "14:15", x: 0, y: 20, color: "var(--j3-ssr-dark)" },
            { id: "review", label: "Verifier", role: "Scout", model: "Neon", state: "review", time: "14:18", x: 300, y: 20 },
          ],
          groups: [{ id: "lead", label: "Routing", nodes: ["plan"], color: "var(--j3-local-dark)" }],
          links: [{ id: "review", from: "plan", to: "review", label: "Review" }],
          modelValue: "plan",
        }),
      ),
      h(
        J3NodeChip,
        {
          id: "ssr-chip-compact",
          density: "compact",
          state: "working",
          selected: false,
          color: "var(--j3-ssr-dark)",
        },
        {
          title: () => "Documentation reviewer",
          state: () => h(J3Status, { state: "working" }),
          time: () => "14:15",
          meta: () => "Local preview · high",
          counts: () => "2 requests · 4 checks",
        },
      ),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "graph-ssr";
host.innerHTML = state.ssrHtml = state.initialSsrHtml ?? await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
