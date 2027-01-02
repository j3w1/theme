import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3AgentGraph, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-agent-graphs" }, [
      h(J3AgentGraph, {
        label: "SSR agent graph",
        agents: [
          { id: "lead", name: "Lead", role: "Lead", state: "working", updatedAt: "16:10" },
          { id: "coord", name: "Coordinator", state: "needs-you", parentId: "lead", attentionReason: "Approve card" },
        ],
        tools: [{ id: "git", name: "Git CLI", kind: "cli", state: "ok" }],
        calls: [{ id: "c1", agentId: "lead", toolId: "git", direction: "call", state: "calling", durationMs: 40 }],
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "agent-graph-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
