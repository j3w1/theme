import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DataTable, J3FilterBar, J3Provider, J3Table } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const columns = [
  { key: "id", label: "Order" },
  { key: "label", label: "Contents" },
  { key: "count", label: "Items", numeric: true },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18 },
  { id: "R15", label: "Packing slips", count: 8 },
  { id: "R16", label: "Shelf markers", count: 42 },
];

const tree = () =>
  h(J3Provider, null, () =>
    h("div", { id: "ssr-tables" }, [
      h(J3Table, {
        label: "Static orders",
        columns,
        rows,
        columnSet: rows,
        showNumbers: true,
      }),
      h(J3DataTable, {
        label: "Interactive orders",
        columns,
        rows,
        filterable: true,
        selectRows: true,
        selected: ["R14"],
        pageSize: 2,
      }),
      h(J3FilterBar, {
        modelValue: "",
        filters: ["All", "Open", "Failed"],
        active: "All",
        label: "Find a shipment",
      }),
    ]),
  );

const windowedRows = Array.from({ length: 500 }, (_, i) => ({ id: `S-${i + 1}`, label: `Lot ${i + 1}`, count: i + 1 }));
const windowedTree = () =>
  h(J3Provider, null, () =>
    h(J3DataTable, {
      label: "Windowed SSR orders",
      columns,
      rowKey: "id",
      rows: windowedRows,
      selectRows: true,
      selected: ["S-1"],
      height: 300,
    }),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "tables-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
const windowedHost = document.body.appendChild(document.createElement("section"));
windowedHost.id = "tables-ssr-windowed";
windowedHost.innerHTML = await renderToString(createSSRApp(windowedTree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  createSSRApp(windowedTree).use(UI).mount(windowedHost);
  state.ssrHydrated = true;
};
