import { createApp, h, withDirectives } from "vue";
import UI, { J3Icon, J3Provider, vJ3Selectable } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "provider-icons";
createApp(() => h(J3Provider, { selectable: false, motion: "reduce" }, () => [
  h("span", "Chrome"),
  h("input", { "aria-label": "Editable" }),
  h(J3Provider, { selectable: true }, () => [
    h("p", "Content"),
    withDirectives(h("code", "123"), [[vJ3Selectable, "all"]]),
    h(J3Icon, { name: "incoming" }),
    h(J3Icon, { name: "refund", tone: "secondary" }),
    h(J3Icon, { name: "transfer", tone: "active", size: 18 }),
    h(J3Icon, { name: "j3w1", size: 24 }),
  ]),
])).use(UI).mount(target);
