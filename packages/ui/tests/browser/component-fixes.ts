import { createApp, h } from "vue";
import UI, {
  J3Chart, J3ChatRow, J3DataTable, J3Graph, J3Heatmap, J3Provider, J3Status, J3Table, J3Textarea, J3TextField,
} from "../../src/index";

const columns = [
  { key: "order", label: "Order", width: 40, filter: "text" as const },
  { key: "city", label: "City" },
  { key: "destination", label: "Destination and handling instructions for transfer to the regional warehouse" },
];
const rows = [
  { id: "1", order: "B15", city: "Lima", destination: "Central warehouse" },
  { id: "2", order: "A12", city: "Arequipa", destination: "South warehouse" },
];
const inputs = "g j p q y";

const example = (id: string, children: ReturnType<typeof h>[]) =>
  h("section", { id }, children);

const root = document.body.appendChild(document.createElement("main"));
root.id = "component-fixes";
document.getElementById("app")?.setAttribute("hidden", "");
createApp({
  render: () => h(J3Provider, { locale: "en", motion: "reduce" }, {
    default: () => [
      example("stack-table", [
        h(J3Table, { stack: true, columns, rows }),
        h(J3DataTable, { stack: true, filterable: true, columns, rows }),
      ]),
      example("unread-badges", [
        h(J3ChatRow, { name: "Dispatch", count: 2 }),
        h(J3ChatRow, { name: "Warehouse", count: 12 }),
        h(J3ChatRow, { name: "Orders", unread: true }),
      ]),
      example("text-inputs", [
        h(J3TextField, { label: "Plain field", modelValue: inputs }),
        h(J3TextField, { label: "Clearable field", modelValue: inputs, clearable: true }, {
          prefix: () => "Ref",
          suffix: () => "pcs",
        }),
      ]),
      example("empty-charts", [
        h(J3Chart, { items: [], label: "Orders by city" }),
        h(J3Heatmap, { items: [], label: "Orders by hour" }),
      ]),
      example("number-options", [
        h(J3DataTable, { class: "default-numbers", columns: ["order", "city"], rows }),
        h(J3DataTable, { class: "hidden-numbers", columns: ["order", "city"], rows, showNumbers: true, showNumbersToggle: false }),
        h(J3DataTable, { class: "other-actions", columns: ["order", "city"], rows, showNumbersToggle: false }, {
          actions: () => h("button", "Export"),
        }),
      ]),
      example("graph-label", [
        h(J3Graph, {
          label: "Order review",
          nodes: [{ id: "dispatch", label: "Dispatch" }, { id: "review", label: "Review" }],
          links: [{ from: "dispatch", to: "review", label: "Review needed" }],
        }),
      ]),
      example("workflow-status", [
        h(J3Status, { state: "waiting" }),
        h(J3Status, { state: "blocked" }),
        h(J3Status, { state: "waiting", label: "Awaiting reply" }),
      ]),
      example("field-labels", [
        h(J3TextField, { label: "Order", modelValue: "A12" }),
        h(J3Textarea, { label: "Notes", modelValue: "Verify seal" }),
      ]),
    ],
  }),
}).use(UI).mount(root);
