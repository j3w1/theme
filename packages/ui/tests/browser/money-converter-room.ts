import { createApp, h } from "vue";
import UI, { J3FxConverter, J3Provider } from "../../src/index";

// #598: the converter turns on the room at both edges. Each one sits in an unpadded scroller of either direction.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "money-converter-room";
createApp(() => h(J3Provider, null, () => ["ltr", "rtl"].flatMap(dir => ["480px", "300px", "166px", "64px"].flatMap(width => [10000, 98765432.1].map(amount =>
  h("div", { class: "room", dir, "data-name": `${amount} ${dir} ${width}`, style: `width: ${width}; overflow: auto` }, [h(J3FxConverter, { amount, from: "USD", to: "CNY" })]))))))
  .use(UI)
  .mount(target);
