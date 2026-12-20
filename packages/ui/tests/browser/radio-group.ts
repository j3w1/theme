import { createApp, h, reactive } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3RadioGroup, type J3ChoiceItem, type J3RadioGroupProps } from "../../src/index";

// The J3RadioGroup states from the C1 inventory (row 15) with v1.38's specimen options, each bound with v-model so real
// presses and keys change them; every update is recorded in window.radioEvents. Also J3RadioGroup inside a J3Field,
// inside a disabled J3Fieldset, horizontal, and a keyboard journey between two buttons.
const events: string[] = [];
(window as unknown as { radioEvents: string[] }).radioEvents = events;
const values = reactive<Record<string, string | number | undefined>>({
  usage: "Newest first", focus: "Focused option row", error: undefined, disabled: "Compact", row: "Compact",
  field: undefined, fieldset: "Now", journey: "Oldest first",
});
const sortOrder: J3ChoiceItem[] = ["Newest first", "Oldest first", { label: "Manual order (locked)", disabled: true }];
const group = (id: string, props: J3RadioGroupProps = {}) => h(J3RadioGroup, {
  "data-id": id, ...props, modelValue: values[id],
  "onUpdate:modelValue": (value: string | number) => { events.push(`${id}:${value}`); values[id] = value; },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "radios";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 8px" }, [
    group("usage", { label: "Sort order", items: sortOrder, hint: "Arrow keys move and choose. Tab leaves the group." }),
    group("focus", { legend: "Focus outline around the row", items: ["Focused option row", "Another option"] }),
    group("error", { legend: "Error state", items: ["Release now", "Schedule for later"], error: "Choose when to publish." }),
    group("disabled", { legend: "Locked layout", items: ["Compact", "Raw"], disabled: true }),
    group("row", { legend: "One-row layout", items: ["Compact", "Split", "Raw"], orientation: "horizontal" }),
  ]),
  h("div", { id: "wired", style: "width: 320px; display: grid; gap: 16px; padding: 8px" }, [
    h(J3Field, { label: "Publish", hint: "Choose one.", required: true }, () => group("field", { items: ["Release now", "Schedule for later"] })),
    h(J3Fieldset, { legend: "Locked", disabled: true }, () => group("fieldset", { legend: "When", items: ["Now", "Later"] })),
  ]),
  // The keyboard journey: a button, the group (its chosen row the one stop; the disabled row skipped), a button after.
  h("div", { id: "journey", style: "display: grid; justify-items: start; gap: 8px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    group("journey", { legend: "Order", items: ["Newest first", { label: "Locked", disabled: true }, "Oldest first", "Manual"] }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
])).use(UI).mount(target);
