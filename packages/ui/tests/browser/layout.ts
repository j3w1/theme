import { createApp, h } from "vue";
import UI, { J3Cluster, J3Grid, J3Stack } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "layouts";
const words = ["Customs", "Warehouse", "Supplier", "Invoice", "Carton", "Shipping", "Store", "Exchange"];
createApp(() => [
  h(J3Stack, { id: "stack" }, () => [h("div", "First"), h("div", "Second")]),
  h(J3Stack, { id: "stack-gap", gap: 4, padding: 12 }, () => [h("p", "First"), h("p", "Second")]),
  h(J3Cluster, { id: "cluster" }, () => words.map(word => h("span", word))),
  h(J3Cluster, { id: "cluster-nowrap", wrap: false }, () => words.map(word => h("span", word))),
  h(J3Grid, { id: "grid" }, () => [h("p", "One"), h("p", "Two"), h("p", "Three")]),
  h(J3Grid, { id: "grid-min", min: 160 }, () => words.map(word => h("p", word + " status and notes"))),
  h(J3Stack, { id: "chrome", selectable: false }, () => [h("span", "Chrome label"), h("input", { "aria-label": "Editable" })]),
  h(J3Cluster, { id: "chrome-cluster", selectable: false }, () => [h("span", "Chrome label"), h("input", { "aria-label": "Editable" })]),
  h(J3Grid, { id: "chrome-grid", selectable: false }, () => [h("span", "Chrome label"), h("input", { "aria-label": "Editable" })]),
]).use(UI).mount(target);
