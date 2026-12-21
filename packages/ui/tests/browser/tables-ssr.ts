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

const ssrWindowedRows = Array.from({ length: 500 }, (_, i) => ({
  id: `S-${String(i + 1).padStart(4, "0")}`,
  label: `Lot ${i + 1}`,
  count: i + 1,
}));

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
      h("div", { id: "ssr-windowed-datatable" }, [
        h(J3DataTable, {
          label: "Windowed SSR orders",
          columns,
          rows: ssrWindowedRows,
          selectRows: true,
          selected: ["S-0001"],
          height: 300,
        }),
      ]),
      h(J3FilterBar, {
        modelValue: "",
        filters: ["All", "Open", "Failed"],
        active: "All",
        label: "Find a shipment",
      }),
    ]),
  );

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "tables-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
state.hydrate = () => {
  createSSRApp(tree).use(UI).mount(host);
  state.ssrHydrated = true;
};
