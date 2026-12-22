import { createApp, h } from "vue";
import UI, { J3Money, J3Provider } from "../../src/index";

// #598: amounts with nothing after them in a container with 1 px of space on both sides, inside an unpadded scroller of either direction.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-end-room";
const amounts = [
  ["row", { amount: 1240, size: "row", signed: true }], ["list", { amount: -18400.5, size: "list", signed: true }],
  ["hero", { amount: 9420.5, size: "hero", kind: "balance" }], ["masked", { amount: 1240, masked: true }],
] as const;
// Totals that wrap onto further lines, one amount flush with the end, and one in a column that shrinks to its digits.
const layouts = [["wrap", "display: flex; flex-wrap: wrap; gap: 2px"], ["end", "text-align: end"], ["shrink", "display: grid; justify-items: end; grid-template-columns: minmax(0, max-content)"]] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["max-content", "300px", "90px", "2px"].flatMap(width =>
  layouts.flatMap(([layout, style]) => amounts.map(([name, props]) =>
    h("div", { class: "room", dir, "data-name": `${name} ${layout} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [
      h("div", { class: "pad", style: `padding-inline: 1px; ${style}` }, Array.from({ length: layout === "wrap" ? 3 : 1 }, () => h(J3Money, props))),
    ])))))))
  .use(UI)
  .mount(target);
