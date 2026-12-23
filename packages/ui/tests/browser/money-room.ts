import { createApp, h } from "vue";
import UI, { J3AssetRow, J3DocumentCard, J3Provider, type J3DocumentCardProps } from "../../src/index";

// #580: the containers that turn on --j3-money-start-room, each in an unpadded scroller of either direction. The narrow
// widths include some where the asset row's amount column shrinks to nothing.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-room";
const card: J3DocumentCardProps = { title: "December goods", parties: "Tallowbox", amount: 226350, currency: "CNY", type: "XLSX" };
const row = { name: "US Dollar Reserve", code: "USD", currency: "USD", amount: -18400.5, changePct: 2.4 };
const items = [
  ["card", () => h(J3DocumentCard, card)],
  ["card-list", () => h(J3DocumentCard, { ...card, view: "list" })],
  ["row", () => h(J3AssetRow, row)],
  ["row-static", () => h(J3AssetRow, { ...row, interactive: false })],
  ["row-spark", () => h(J3AssetRow, { ...row, changePct: undefined, sparkline: [1, 3, 2] })],
  ["row-plain", () => h(J3AssetRow, { ...row, changePct: undefined, interactive: false })],
] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["max-content", "300px", "166px", "134px", "102px", "64px"].flatMap(width => items.map(([name, item]) =>
  h("div", { class: "room", dir, "data-name": `${name} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [item()]))))))
  .use(UI)
  .mount(target);
