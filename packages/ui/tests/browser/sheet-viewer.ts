import { createApp, defineComponent, h, ref } from "vue";
import UI, { J3Provider, J3SheetViewer, type J3Sheet, type J3SheetSelection } from "../../src/index";
// @ts-expect-error The parity descriptions are plain JavaScript without types.
import parity from "../parity/j3sheetviewer.mjs";

// The inventory workbook, a 10,000-row sheet with two long descriptions far down, and the loading, error and empty states.
const { title, sheets } = (parity.states["multi-sheet-workbook"] as { props: { title: string; sheets: J3Sheet[] } }).props;
const long: J3Sheet[] = [{
  name: "Ledger",
  columns: ["Ref", "Description", "Party", "Qty", "Amount (USD)", "Rate"],
  rows: Array.from({ length: 10_000 }, (_, i) => [`L-${i + 1}`, i === 6000 ? "Reinforced export carton, 40 × 30 cm" : i === 8000 ? "Reinforced export carton with moisture barrier and corner posts" : `Line item ${i + 1}`, "North Pier Logistics", i % 40, i * 1.25, 7.2485]),
}];
// Number columns with one blank and one text cell far down, a short text column, and enough width to need no spare room.
const mixed: J3Sheet[] = [{
  name: "Stock",
  columns: ["Id", "Qty", "Price", "Bin", "Description", "Party", "Warehouse", "Address"],
  rows: Array.from({ length: 1000 }, (_, i) => [i + 1, i === 400 ? "" : i % 40, i === 700 ? "n/a" : i % 90, "N1", "Reinforced export carton, 40 × 30 cm", "North Pier Logistics", "Harbour warehouse, second floor", "14 North Pier Road, loading bay 3"]),
}];

const Fixture = defineComponent({
  setup() {
    const selected = ref("");
    const retried = ref(0);
    return () => h(J3Provider, null, () => h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 12px; max-width: 784px" }, [
      h("button", { id: "before" }, "Before"),
      h(J3SheetViewer, {
        id: "sheet-main", title, sheets,
        onSelect: (selection: J3SheetSelection) => { selected.value = `${selection.sheet}|${selection.ref}|${selection.value}|${JSON.stringify(selection.ranges)}`; },
      }),
      h("output", { id: "sheet-selected" }, selected.value),
      h("button", { id: "after" }, "After"),
      h(J3SheetViewer, { id: "sheet-long", title: "Ledger.xlsx", sheets: long }),
      h(J3SheetViewer, { id: "sheet-loading", loading: true }),
      h(J3SheetViewer, { id: "sheet-error", error: "Spreadsheet preview failed.", onRetry: () => { retried.value++; } }),
      h("output", { id: "sheet-retried" }, String(retried.value)),
      h(J3SheetViewer, { id: "sheet-empty", sheets: [] }),
      h(J3SheetViewer, { id: "sheet-mixed", title: "Stock.xlsx", sheets: mixed }),
    ]));
  },
});

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "sheet-viewer-fixture";
createApp(Fixture).use(UI).mount(host);
