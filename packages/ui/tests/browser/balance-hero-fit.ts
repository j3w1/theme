import { createApp, h, ref } from "vue";
import UI, { J3BalanceHero, J3Provider } from "../../src/index";
import { J3_PRIVACY_KEY } from "../../src/primitives/money";

// Analyst A200: the headline amount at the card widths and lengths where it has to shrink, shown and masked.
const amounts = { card: 126480.5, negative: -126480.5, short: 8.5, long: 123456789012.34 };
const target = document.body.appendChild(document.createElement("section"));
target.id = "balance-hero-fit";
for (const masked of [false, true]) {
  const holder = target.appendChild(document.createElement("div"));
  createApp(() => h(J3Provider, null, () => [372, 320].flatMap(width => Object.entries(amounts).map(([name, amount]) =>
    h("div", { style: `width: ${width}px` }, [
      h(J3BalanceHero, { id: `fit-${width}-${name}${masked ? "-masked" : ""}`, label: "Balance", amount, currency: "USD" }),
    ]))))).provide(J3_PRIVACY_KEY, ref(masked)).use(UI).mount(holder);
}
