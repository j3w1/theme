import { createApp, h } from "vue";
import UI, { J3CashFlow, J3Provider } from "../../src/index";

// #598 (Analyst A268): cash flow totals in cards narrower than a total. The card adds 13 px of padding and border on each side. The
// header's button is hidden, because at 200 % text it is wider than these cards itself.
document.getElementById("app")?.setAttribute("hidden", "");
document.head.appendChild(document.createElement("style")).textContent = ".j3-cash-flow .j3-plot-toggle { display: none; }";
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-totals";
const periods = [{ label: "Dec", in: 101600, out: 71850.75 }];
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => [64, 80, 91, 480].map(width =>
  h("div", { class: "room", dir, "data-name": `${dir} ${width}`, style: `width: ${width + 26}px; overflow: auto` }, [h(J3CashFlow, { currency: "USD", periods })])))))
  .use(UI)
  .mount(target);
