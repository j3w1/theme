import { createApp, h, nextTick, ref } from "vue";
import UI, {
  J3DataTable,
  J3FilterBar,
  J3Provider,
  J3Table,
  type J3TableColumn,
  type J3TableRow,
  type J3TableSort,
} from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "tables-harness";

const staticColumns: J3TableColumn[] = [
  { key: "id", label: "Component" },
  { key: "family", label: "Family" },
  { key: "priority", label: "Priority" },
  { key: "states", label: "States", numeric: true },
];

const staticRows: J3TableRow[] = [
  { id: "tabs", family: "navigation", priority: "R1", states: 7 },
  { id: "menu", family: "navigation", priority: "R1", states: 8 },
  { id: "table", family: "display", priority: "R1", states: 8 },
  { id: "chart", family: "display", priority: "R2", states: 0 },
];

const zebraRows: J3TableRow[] = [
  { id: "R14", city: "Arequipa", boxes: 18 },
  { id: "R15", city: "Lima", boxes: 6 },
  { id: "R16", city: "Cusco", boxes: 25 },
  { id: "R17", city: "Piura", boxes: 12 },
  { id: "R18", city: "Tacna", boxes: 4 },
  { id: "R19", city: "Iquitos", boxes: 16 },
];

const dtColumns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "label", label: "Contents" },
  { key: "count", label: "Items", numeric: true },
];

const dtRows: J3TableRow[] = [
  { id: "R14", label: "Red labels", count: 18 },
  { id: "R15", label: "Packing slips", count: 8 },
  { id: "R16", label: "Archived carton", count: 4, disabled: true },
  { id: "R17", label: "Return labels", count: 6 },
];

const inlineColumns: J3TableColumn[] = [
  { key: "id", label: "Component", filter: "text" },
  { key: "group", label: "Group", filter: ["Navigation", "Data display", "Actions"] },
  { key: "states", label: "States", numeric: true },
];

const inlineRows: J3TableRow[] = [
  { id: "J3Tabs", group: "Navigation", states: 7 },
  { id: "J3Table", group: "Data display", states: 5 },
  { id: "J3DataTable", group: "Data display", states: 8 },
  { id: "J3Button", group: "Actions", states: 6 },
];

const dtSelected = ref<Array<string | number>>(["R14"]);
const dtSort = ref<J3TableSort | undefined>(undefined);
const inlineFilters = ref<Record<string, string | number>>({ id: "", group: "" });
const filterQuery = ref("red");
const filterActive = ref<string | number | undefined>("Open");

const windowedColumns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "supplier", label: "Supplier", fill: true },
  { key: "region", label: "Region" },
  { key: "items", label: "Items", numeric: true },
];
const windowedRows: J3TableRow[] = Array.from({ length: 10_000 }, (_, i) => ({
  id: `W-${String(i + 1).padStart(5, "0")}`,
  supplier: `Supplier Hub ${i + 1}`,
  region: i % 2 === 0 ? "Andes" : "Pacific",
  items: (i * 13 + 7) % 1000,
  disabled: i === 2,
}));
const windowedSelected = ref<Array<string | number>>([]);
const windowedSort = ref<J3TableSort | undefined>(undefined);
const editorRows = windowedRows.slice(0, 201);
// Every second amount is empty: a row with J3Money is naturally taller than one without.
const moneyRows: J3TableRow[] = Array.from({ length: 1000 }, (_, i) => ({ id: `M-${i}`, total: i % 2 ? "" : 12.5 }));
const lateMoneyRows: J3TableRow[] = Array.from({ length: 1000 }, (_, i) => ({ id: `L-${i}`, total: i < 500 ? "" : 12.5 }));
// An application may show line breaks in its cells. Every 25th note has five lines, the others have one.
const notes = (name: string): J3TableRow[] =>
  Array.from({ length: 1000 }, (_, i) => ({ id: `${name}-${i}`, note: i % 25 === 3 ? "one\ntwo\nthree\nfour\nfive" : "one" }));
const noteRows = ref(notes("N"));
const noteSelected = ref<Array<string | number>>([]);
const noteTable = ref<InstanceType<typeof J3DataTable> | null>(null);
const lateTable = ref<InstanceType<typeof J3DataTable> | null>(null);
const editorQuery = ref("W-000");

const wideStickyColumns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "origin", label: "Origin warehouse" },
  { key: "destination", label: "Destination warehouse" },
  { key: "carrier", label: "Carrier service" },
  { key: "notes", label: "Handling instructions" },
  { key: "boxes", label: "Boxes", numeric: true },
];

const wideStickyRows: J3TableRow[] = [
  { id: "R14", origin: "Arequipa Central Hub", destination: "Lima South Terminal", carrier: "Andes Express Freight", notes: "Keep dry and upright", boxes: 18 },
  { id: "R15", origin: "Cusco Highland Depot", destination: "Piura Coastal Dock", carrier: "Pacific Cargo Line", notes: "Verify customs seal", boxes: 24 },
];

createApp(() =>
  h(J3Provider, null, () =>
    h("div", {
      id: "tables-canvas",
      style: "padding: 24px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; max-width: 760px",
    }, [
      h("div", { id: "table-static-host" }, [
        h(J3Table, {
          label: "Components",
          columns: staticColumns,
          rows: staticRows,
          columnSet: staticRows,
        }),
      ]),
      h("div", { id: "table-zebra-host" }, [
        h(J3Table, {
          label: "Weekly dispatches",
          columns: [
            { key: "id", label: "Order" },
            { key: "city", label: "City" },
            { key: "boxes", label: "Boxes", numeric: true },
          ],
          rows: zebraRows,
          selected: ["R17"],
          showNumbers: true,
        }),
      ]),
      h("div", { id: "table-wide-sticky-host", style: "max-width: 280px" }, [
        h(J3Table, {
          label: "Wide scroll table",
          columns: wideStickyColumns,
          rows: wideStickyRows,
        }),
      ]),
      h("div", { id: "table-wide-sticky-rtl-host", dir: "rtl", style: "max-width: 280px" }, [
        h(J3Table, {
          label: "Wide RTL scroll table",
          columns: wideStickyColumns,
          rows: wideStickyRows,
        }),
      ]),
      h("div", { id: "table-money-host" }, [
        h(J3Table, {
          label: "Statement",
          columns: [
            { key: "title", label: "Entry" },
            { key: "amount", label: "Amount (USD)", numeric: true },
          ],
          rows: [
            { id: 1, title: "Fee", amount: 20, kind: "fee", direction: "out" },
            { id: 2, title: "Payment", amount: 450, direction: "in" },
            { id: 3, title: "Unavailable", amount: 420, disabled: true },
          ],
        }),
      ]),
      h("div", { id: "table-empty-host" }, [
        h(J3Table, {
          label: "Empty orders",
          columns: [
            { key: "label", label: "Order" },
            { key: "count", label: "Qty", numeric: true },
          ],
          rows: [],
          empty: "No rows to display.",
        }),
      ]),
      h("div", { id: "table-skeleton-host" }, [
        h(J3Table, {
          label: "Loading orders",
          columns: [
            { key: "label", label: "Order" },
            { key: "count", label: "Qty", numeric: true },
          ],
          loading: true,
        }),
      ]),
      h("div", { id: "table-error-host" }, [
        h(J3Table, {
          label: "Failed orders",
          columns: dtColumns,
          error: "Orders unavailable.",
        }),
      ]),
      h("div", { id: "table-stack-host" }, [
        h(J3Table, {
          label: "Stacked orders",
          columns: dtColumns,
          rows: dtRows.slice(0, 2),
          stack: true,
        }),
      ]),
      h("div", { id: "datatable-main-host" }, [
        h(
          J3DataTable,
          {
            label: "Orders",
            columns: dtColumns,
            rows: dtRows,
            filterable: true,
            selectRows: true,
            selected: dtSelected.value,
            sort: dtSort.value,
            pageSize: 3,
            "onUpdate:selected": (next: Array<string | number>) => { dtSelected.value = next; },
            "onUpdate:sort": (next: J3TableSort) => { dtSort.value = next; },
          },
          {
            actions: () =>
              h("div", { id: "slotted-static-table-host" }, [
                h(J3Table, {
                  label: "Slotted static summary",
                  columns: [
                    { key: "id", label: "Code" },
                    { key: "note", label: "Note" },
                  ],
                  rows: [{ id: "S1", note: "Static slot row" }],
                }),
              ]),
          },
        ),
      ]),
      h("div", { id: "datatable-inline-host" }, [
        h(J3DataTable, {
          label: "Component states",
          columns: inlineColumns,
          rows: inlineRows,
          filterable: true,
          filters: inlineFilters.value,
          "onUpdate:filters": (next: Record<string, string | number>) => { inlineFilters.value = next; },
        }),
      ]),
      h("div", { id: "datatable-windowed-host" }, [
        h(J3DataTable, {
          label: "Windowed orders",
          columns: windowedColumns,
          rowKey: "id",
          rows: windowedRows,
          filterable: true,
          selectRows: true,
          showNumbers: true,
          height: 360,
          selected: windowedSelected.value,
          sort: windowedSort.value,
          "onUpdate:selected": (next: Array<string | number>) => { windowedSelected.value = next; },
          "onUpdate:sort": (next: J3TableSort) => { windowedSort.value = next; },
        }),
      ]),
      h("div", { id: "datatable-measured-host" }, [
        h("button", { onClick: () => { windowedSort.value = { key: "id", direction: "desc" }; } }, "Reverse orders"),
      ]),
      h("div", { id: "datatable-money-host" }, [
        h(J3DataTable, { label: "Amounts", rowKey: "id", rows: moneyRows, columns: ["id", { key: "total", label: "Total", money: true }] }),
      ]),
      h("div", { id: "datatable-late-host" }, [
        h("button", { onClick: () => { lateTable.value?.scrollToIndex(700); } }, "Go to row 700"),
        h("button", { onClick: () => { lateTable.value?.scrollToIndex(999, "end"); } }, "Go to the end"),
        h(J3DataTable, {
          ref: lateTable, label: "Late amounts", rowKey: "id", rows: lateMoneyRows,
          columns: ["id", { key: "total", label: "Total", money: true }],
        }),
      ]),
      h("div", { id: "datatable-notes-host" }, [
        h("style", "#datatable-notes-host tbody td { white-space: pre; }"),
        h("button", { onClick: () => { noteTable.value?.scrollToIndex(700); } }, "Go to note 700"),
        h("button", { onClick: () => { noteRows.value = []; } }, "Clear notes"),
        h("button", { onClick: () => { noteRows.value = notes("M"); } }, "Load other notes"),
        h("button", { onClick: async () => {
          noteRows.value = notes("P");
          await nextTick();
          document.querySelector("#datatable-notes-host .j3-scroll-area-viewport")!.scrollTop = 9000;
        } }, "Load notes and scroll"),
        h(J3DataTable, { ref: noteTable, label: "Notes", rowKey: "id", rows: noteRows.value, columns: ["id", { key: "note", label: "Note" }], selectRows: true,
          selected: noteSelected.value, "onUpdate:selected": (next: Array<string | number>) => { noteSelected.value = next; } }),
      ]),
      h("div", { id: "datatable-more-host" }, [
        h(J3DataTable, { label: "Long pages", rowKey: "id", rows: moneyRows, columns: ["id"], pageSize: 150 }),
      ]),
      h("div", { id: "datatable-editor-host" }, [
        h("button", { onClick: () => { editorQuery.value = editorQuery.value ? "" : "W-000"; } }, "Toggle query"),
        h(J3DataTable, {
          columns: ["id"], rowKey: "id", rows: editorRows, selectRows: true, query: editorQuery.value, showNumbers: Boolean(editorQuery.value),
        }, {
          cell: () => h("div", { contenteditable: "true" }, "Draft"),
        }),
      ]),
      h("div", { id: "filterbar-host" }, [
        h(J3FilterBar, {
          modelValue: filterQuery.value,
          filters: ["All", "Open", "Failed"],
          active: filterActive.value,
          label: "Find a shipment",
          "onUpdate:modelValue": (v: string) => { filterQuery.value = v; },
          "onUpdate:active": (v: string | number | undefined) => { filterActive.value = v; },
        }),
      ]),
    ]),
  ),
).use(UI).mount(target);
