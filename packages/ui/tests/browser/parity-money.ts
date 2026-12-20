import { createApp, h, nextTick } from "vue";
import UI, { J3CurrencyCoin, J3Money, J3Provider } from "../../src/index";

// Kit side of J3Money and J3CurrencyCoin v1.38 parity descriptions (tests/parity/j3money.mjs, j3currencycoin.mjs).
// Declares no custom parityInputs (all specimen props are static here); kept P5-compatible (#221).
export const parityInputs: readonly string[] = [];

const SPECIMENS = [
  { id: "pm-inflow", component: "J3Money", props: { amount: 1240, signed: true } },
  { id: "pm-outflow", component: "J3Money", props: { amount: -318.5, signed: true } },
  { id: "pm-zero", component: "J3Money", props: { amount: 0, signed: true } },
  { id: "pm-disabled", component: "J3Money", props: { amount: 120, disabled: true, signed: true } },
  { id: "pc-single", component: "J3CurrencyCoin", props: { code: "USD", size: 24 } },
  { id: "pc-pair", component: "J3CurrencyCoin", props: { code: "USD", quote: "CNY", size: 24 } },
  { id: "pc-fallback", component: "J3CurrencyCoin", props: { code: "XTS", quote: "XXX", size: 32 } },
] as const;

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Money" && input.component !== "J3CurrencyCoin") {
  throw new Error(`parity-money.ts renders J3Money or J3CurrencyCoin, not ${input.component}`);
}

const specimens = () => SPECIMENS
  .filter(entry => entry.component === input.component)
  .map(entry => entry.component === "J3Money"
    ? h("div", [h(J3Money, { id: entry.id, ...entry.props })])
    : h("div", [h(J3CurrencyCoin, { id: entry.id, ...entry.props })]));

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [
        h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, specimens()),
      ]),
    ]),
  ]),
])).use(UI).mount(target);

void nextTick(() => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const content = document.getElementById("parity-content")!;
  content.style.cssText = "position: relative";
  Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  holder.style.cssText = "position: absolute; display: flex; align-items: flex-start; transition-property: none";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});
