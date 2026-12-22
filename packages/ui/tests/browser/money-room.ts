import { createApp, h } from "vue";
import UI, { J3AssetRow, J3DocumentCard, J3Provider } from "../../src/index";

// #580: the containers that turn on --j3-money-start-room, each in an unpadded scroller of either direction and three widths.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-room";
const card = { title: "December goods", supplier: "Tallowbox", amount: 226350, currency: "CNY", type: "XLSX" };
const row = { name: "US Dollar Reserve", code: "USD", currency: "USD", amount: -18400.5, changePct: 2.4 };
const items = [
  ["card", () => h(J3DocumentCard, { ...card, id: "room-card" } as never)],
  ["card-list", () => h(J3DocumentCard, { ...card, id: "room-list", layout: "list" } as never)],
  ["row", () => h(J3AssetRow, row)],
  ["row-static", () => h(J3AssetRow, { ...row, interactive: false })],
] as const;
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["max-content", "300px", "150px"].flatMap(width => items.map(([name, item]) =>
  h("div", { class: "room", dir, "data-name": `${name} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [item()]))))))
  .use(UI)
  .mount(target);
