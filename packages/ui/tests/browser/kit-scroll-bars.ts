import { createApp, h, ref } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Chart, J3JsonViewer, J3Money, J3Provider } from "../../src/index";

declare global {
  interface Window { kitPresses: string[] }
}

const target = document.body.appendChild(document.createElement("section"));
target.id = "kit-scroll-bars";
window.kitPresses = [];
const shown = ref(["Review", "Approve", "Escalate", "Archive", "Forward"]);
const group = (id: string, labels: string[]) => h("div", { id, style: "width: 200px; margin: 24px" }, [
  h(J3ButtonGroup, { label: id }, () => labels.map((label) => h(J3Button, { key: label, onClick: () => window.kitPresses.push(label) }, () => label))),
]);
const json = (id: string, value: object, width: number) => h("div", { id, style: `width: ${width}px; margin: 24px` }, [
  h(J3JsonViewer, { label: id, value, expandDepth: 2, copyable: true }),
]);
createApp(() => h(J3Provider, null, () => [
  group("group-long", shown.value),
  group("group-short", ["Yes", "No"]),
  json("json-long", { order: { note: "A long literal that does not fit into this narrow viewer at all" }, count: 2 }, 240),
  json("json-short", { a: { b: 1 }, c: { d: 2 } }, 400),
  h("div", { id: "money", style: "width: 60px; margin: 24px" }, [h(J3Money, { amount: 1234567.89, currency: "USD" })]),
  h("div", { id: "chart", style: "width: 220px; margin: 24px" }, [
    h(J3Chart, { label: "Orders", type: "bar", height: 130, items: Array.from({ length: 24 }, (_, i) => ({ label: `UnbrokenWarehouseName${i + 1}`, value: 1000000 + i })) }),
  ]),
  h("div", { id: "chart-wide", style: "width: 220px; margin: 24px" }, [
    h(J3Chart, {
      label: "Stages", type: "multi-line", height: 130, series: Array.from({ length: 12 }, (_, i) => `S${i + 1}`),
      items: Array.from({ length: 3 }, (_, i) => ({ label: `P${i + 1}`, bars: Array.from({ length: 12 }, (_, j) => 100 * i + j) })),
    }),
  ]),
])).use(UI).mount(target);
