import { createApp, h } from "vue";
import UI, { J3Ledger, J3Provider, J3Reconcile, J3StatList } from "../../src/index";

// #587: the list components that turn on the room at the edges of their amounts, each in an unpadded scroller of either direction.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-list-room";
const movements = [
  { id: 1, day: "Thu", title: "Hosting", amount: -1240.5, currency: "USD" },
  { id: 2, day: "Thu", title: "Refund", amount: 300, currency: "USD" },
  { id: 3, day: "Wed", title: "Domain", amount: -86.2, currency: "USD" },
  { id: 4, day: "Wed", title: "Payout", amount: 98765.4, currency: "CNY" },
];
const figures = [
  { label: "Income", value: 98765.4, currency: "USD", money: true, signed: true, kind: "in" as const },
  { label: "Spent", value: -71850.75, currency: "USD", money: true, signed: true, kind: "out" as const },
];
const items = [
  ["ledger", () => h(J3Ledger, { items: movements })],
  ["reconcile", () => h(J3Reconcile, { state: "partial", left: { title: "Invoice", amount: 98765.4, currency: "USD" }, right: { title: "Payment", amount: 86420.15, currency: "USD" } })],
  ["statlist", () => h(J3StatList, { items: figures })],
] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["700px", "300px", "166px", "64px"].flatMap(width => items.map(([name, item]) =>
  h("div", { class: "room", dir, "data-name": `${name} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [item()]))))))
  .use(UI)
  .mount(target);
