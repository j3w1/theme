import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Handoff, J3Provider } from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-handoffs" }, [
      h(J3Handoff, {
        "data-ssr": "handoff-main",
        label: "SSR relay",
        stages: [
          { id: "lead", label: "Lead", role: "Planner", state: "ok", time: "14:00" },
          { id: "build", label: "Builder", state: "working" },
        ],
        handoffs: [
          {
            id: "h1",
            from: "lead",
            to: "build",
            items: [
              { label: "Brief", status: "passed", value: "v2" },
              { label: "Old notes", status: "dropped", reason: "Trimmed" },
            ],
          },
        ],
        modelValue: "h1",
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "handoff-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
