import { createApp, h } from "vue";
import UI, { J3CashFlow, J3FxConverter, J3Provider } from "../../src/index";

// #598: the containers that turn on the room at both edges, each in an unpadded scroller of either direction.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-container-room";
const periods = [{ label: "Nov", in: 48200, out: 39150.5 }, { label: "Dec", in: 53400, out: 32700.25 }];
const items = [
  ["converter", () => h(J3FxConverter, { amount: 10000, from: "USD", to: "CNY" })],
  ["converter-long", () => h(J3FxConverter, { amount: 98765432.1, from: "USD", to: "CNY" })],
  ["cash-flow", () => h(J3CashFlow, { currency: "USD", periods })],
] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["480px", "300px", "166px", "64px"].flatMap(width => items.map(([name, item]) =>
  h("div", { class: "room", dir, "data-name": `${name} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [item()]))))))
  .use(UI)
  .mount(target);
