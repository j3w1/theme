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

// Read before the page is interactive: every 25th note of the second table has five lines.
const longTree = (name: string, tall: boolean) => () =>
  h(J3Provider, null, () => [
    h("style", ".tables-ssr-long tbody td { white-space: pre; }"),
    h(J3DataTable, {
      label: `Long SSR notes ${name}`,
      columns: ["id", { key: "note", label: "Note" }],
      rowKey: "id",
      rows: Array.from({ length: 1000 }, (_, i) => ({ id: `${name}-${i}`, note: tall && i % 25 === 3 ? "one\ntwo\nthree\nfour\nfive" : "one" })),
    }),
  ]);
const longTables = [["even", longTree("even", false)], ["notes", longTree("notes", true)]] as const;

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "tables-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(tree).use(UI));
const windowedHost = document.body.appendChild(document.createElement("section"));
windowedHost.id = "tables-ssr-windowed";
windowedHost.innerHTML = await renderToString(createSSRApp(windowedTree).use(UI));
const longHosts = await Promise.all(longTables.map(async ([name, longTable]) => {
  const longHost = document.body.appendChild(document.createElement("section"));
  longHost.id = `tables-ssr-${name}`;
  longHost.className = "tables-ssr-long";
  longHost.innerHTML = await renderToString(createSSRApp(longTable).use(UI));
  return [longHost, longTable] as const;
}));
state.hydrate = () => {
  for (const [longHost, longTable] of longHosts) createSSRApp(longTable).use(UI).mount(longHost);
  createSSRApp(tree).use(UI).mount(host);
  createSSRApp(windowedTree).use(UI).mount(windowedHost);
  state.ssrHydrated = true;
};
