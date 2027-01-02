import { createApp, h, withDirectives } from "vue";
import UI, { J3Button, J3ButtonGroup, J3Icon, J3NodeChip, J3Provider, vJ3Selectable } from "../../src/index";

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

const prTarget = document.body.appendChild(document.createElement("section"));
prTarget.id = "pr-icons";
createApp(() => h(J3Provider, () => [
  h("p", [
    h(J3Icon, { id: "pr-draft", name: "pr-draft" }),
    h(J3Icon, { id: "pr-running", name: "pr-running" }),
    h(J3Icon, { id: "pr-failed", name: "pr-failed" }),
    h(J3Icon, { id: "pr-ready", name: "pr-ready" }),
    h(J3Icon, { id: "pr-merged", name: "pr-merged" }),
    h(J3Icon, { id: "pr-closed", name: "pr-closed" }),
    h(J3Icon, { id: "pr-override", name: "pr-merged", style: "color: var(--color-v5-heading)" }),
  ]),
])).use(UI).mount(prTarget);

const roleTarget = document.body.appendChild(document.createElement("section"));
roleTarget.id = "role-icons";
const ROLES = ["director", "lead", "orchestrator", "reviewer", "scout", "analyst", "challenger"] as const;
createApp(() => h(J3Provider, () => [
  h("p", ROLES.map((role) => h(J3Icon, { id: `role-icon-${role}`, name: role, size: 16 }))),
  h("div", ROLES.map((role) => h(J3NodeChip, { id: `role-chip-${role}`, label: role, role, state: "working" }))),
])).use(UI).mount(roleTarget);
