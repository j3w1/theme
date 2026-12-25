import { createApp, h } from "vue";
import UI, { J3BalanceHero, J3CashFlow, J3FxConverter, J3Provider } from "../../src/index";

// #598: the containers that turn on the room at both edges, and the balance hero's approximate row (start edge only), each in an unpadded scroller of either direction.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-container-room";
const periods = [{ label: "Nov", in: 48200, out: 39150.5 }, { label: "Dec", in: 53400, out: 32700.25 }];
const quote = { from: "USD", to: "CNY", rates: { "USD/CNY": 7.2485 }, feePct: 0.25, asOf: "14:02", source: "Desk quote", ageMinutes: 3 };
const items = [
  ["converter", () => h(J3FxConverter, { amount: 10000, ...quote })],
  ["converter-long", () => h(J3FxConverter, { amount: 98765432.1, ...quote })],
  ["cash-flow", () => h(J3CashFlow, { currency: "USD", periods })],
  ["hero", () => h(J3BalanceHero, { label: "Total balance", amount: 9420.5, currency: "USD", approxAmount: 68284.5, approxCurrency: "CNY" })],
] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["480px", "300px", "166px", "64px"].flatMap(width => items.map(([name, item]) =>
  h("div", { class: "room", dir, "data-name": `${name} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [item()]))))))
  .use(UI)
  .mount(target);
