import { createApp, h, withDirectives } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Icon, J3Provider, vJ3Selectable } from "../../src/index";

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

// Its own section, so the icon counts in the section above do not change.
const hiddenTarget = document.body.appendChild(document.createElement("section"));
hiddenTarget.id = "hidden-icons";
createApp(() => h(J3Provider, () => [
  h("p", [
    h(J3Icon, { id: "hidden-alone", name: "refund", hidden: true }),
    h(J3Icon, { id: "hidden-sized", name: "refund", size: 24, hidden: true }),
    h(J3Icon, { id: "hidden-mark", name: "j3w1", size: 24, hidden: true }),
    h(J3Icon, { id: "shown-icon", name: "refund", size: 18 }),
  ]),
  h(J3ButtonGroup, { label: "Hidden icon" }, () => [
    h(J3Button, null, {
      icon: () => h("span", [h(J3Icon, { id: "hidden-grouped", name: "refund", size: 24, hidden: true })]),
      default: () => "Refund",
    }),
  ]),
])).use(UI).mount(hiddenTarget);
