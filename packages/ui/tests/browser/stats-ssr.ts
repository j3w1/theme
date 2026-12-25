import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3DescriptionList,
  J3Provider,
  J3Stat,
  J3StatList,
  type J3StatListItem,
} from "../../src/index";

const state = window as unknown as {
  ssrHtml: string;
  ssrHydrated: boolean;
  hydrate: () => void;
};

const ITEMS: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

const tree = () =>
  defineComponent({
    render: () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-stats-wrap" }, [
          h(J3Stat, { id: "ssr-stat", framed: true, label: "Components", value: 70, detail: "+12%" }),
          h(J3Stat, { id: "ssr-stat-error", framed: true, error: "Unavailable" }),
          h(J3StatList, { id: "ssr-stat-list", title: "Treasury snapshot", items: ITEMS }),
          h(J3StatList, { id: "ssr-stat-list-empty", items: [] }),
          h(J3DescriptionList, { id: "ssr-dl", items: { Commit: "cd721daf", Status: "✓ verified" }, selectable: "all" }),
        ]),
      ),
  });

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "stats-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree()).use(UI));
state.hydrate = () => {
  createSSRApp(tree()).use(UI).mount(host);
  state.ssrHydrated = true;
};
