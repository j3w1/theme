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
    h("span", { style: "color: var(--color-v5-icon)" }, [h(J3Icon, { name: "incoming" })]),
    h("span", { style: "color: var(--color-v5-muted)" }, [h(J3Icon, { name: "refund" })]),
    h("span", { style: "color: var(--color-v5-active)" }, [h(J3Icon, { name: "transfer", size: 18 })]),
    h("span", { style: "color: var(--color-v5-heading)" }, [h(J3Icon, { name: "exchange" })]),
    h("span", { style: "color: var(--color-v5-heading)" }, [h(J3Icon, { name: "exchange", brand: true })]),
    h(J3Icon, { name: "j3w1", size: 24 }),
  ]),
])).use(UI).mount(target);
