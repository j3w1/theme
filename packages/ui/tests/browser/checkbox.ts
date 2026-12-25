import { createApp, h, reactive } from "vue";
import UI, { J3Checkbox, J3Field, J3Fieldset, J3Provider, type J3CheckboxProps } from "../../src/index";

// The J3Checkbox states from the C1 inventory (row 14) with v1.38's specimen labels, each bound with v-model so real
// presses and keys change them; every update is recorded in window.checkboxEvents. Also J3Checkbox inside a J3Field,
// inside a disabled J3Fieldset, under a reduced-motion provider, and a keyboard journey. #named holds two boxes with no
// label, named by an aria-label and an aria-labelledby attribute; #bare-checkboxes holds an invalid box mounted with
// no J3Provider at all.
const events: string[] = [];
(window as unknown as { checkboxEvents: string[] }).checkboxEvents = events;
const values = reactive<Record<string, boolean>>({
  rest: false, on: true, mixed: false, "disabled-off": false, "disabled-on": true, invalid: false, readonly: true,
  "field-own": false, "field-bare": false, fieldset: true, reduced: false, "journey-a": false, "journey-b": false, "journey-c": true,
});
const box = (id: string, props: J3CheckboxProps = {}) => h(J3Checkbox, {
  "data-id": id, ...props, modelValue: values[id],
  "onUpdate:modelValue": (value: boolean) => { events.push(`${id}:${value}`); values[id] = value; },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "checkboxes";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 8px" }, [
    box("rest", { label: "Wrap long lines" }),
    box("on", { label: "Wrap long lines" }),
    box("mixed", { label: "All exports (2 of 3)", indeterminate: true }),
    box("disabled-off", { label: "Disabled off (38%)", disabled: true }),
    box("disabled-on", { label: "Disabled on (38%)", disabled: true }),
    box("invalid", { label: "Accept release checklist", error: "Confirm the checklist before publishing." }),
    box("readonly", { label: "Signed by CI", readonly: true }),
  ]),
  h("div", { id: "named", style: "display: grid; justify-items: start; gap: 16px; padding: 8px" }, [
    h("span", { id: "row-2-name" }, "Select row 2"),
    h(J3Checkbox, { "data-id": "aria-label", "aria-label": "Select row 1", class: "row-box", style: "margin: 2px" }),
    h(J3Checkbox, { "data-id": "aria-labelledby", "aria-labelledby": "row-2-name" }),
  ]),
  // A247: rows directly under each other in a narrow column: one line, a label that wraps and holds a long word, one line.
  h("div", { id: "rows", style: "width: 180px; display: grid" }, [
    h(J3Checkbox, { "data-id": "row-first", label: "Exports" }),
    h(J3Checkbox, { "data-id": "row-long", label: "Accept tokens.resolved.json for every exported package" }),
    h(J3Checkbox, { "data-id": "row-last", label: "Digests" }),
  ]),
  h("div", { id: "wired", style: "width: 320px; display: grid; gap: 16px; padding: 8px" }, [
    h(J3Field, { id: "field-own-wrap", label: "Terms", hint: "Required before publishing.", required: true }, () => box("field-own", { label: "I accept" })),
    h(J3Field, { id: "field-bare-wrap", label: "Notify the team", error: "Pick one." }, () => box("field-bare")),
    h(J3Fieldset, { id: "locked", legend: "Locked", disabled: true }, () => box("fieldset", { label: "Deploy docs" })),
  ]),
  h(J3Provider, { motion: "reduce" }, () => h("div", { id: "reduced-wrap", style: "padding: 8px" }, [
    box("reduced", { label: "Accept release checklist", error: "Confirm the checklist before publishing." }),
  ])),
  // The keyboard journey: an enabled box, a disabled one that Tab skips, a readonly one, then a button after.
  h("div", { id: "journey", style: "display: grid; justify-items: start; gap: 8px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    box("journey-a", { label: "tokens.css" }),
    h(J3Checkbox, { "data-id": "journey-off", label: "Locked", disabled: true }),
    box("journey-b", { label: "tokens.resolved.json", readonly: true }),
    box("journey-c", { label: "digests.json" }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
])).use(UI).mount(target);

const bare = document.body.appendChild(document.createElement("section"));
bare.id = "bare-checkboxes";
createApp(() => h("div", { style: "padding: 8px" }, [
  h(J3Checkbox, { "data-id": "bare-invalid", label: "Accept release checklist", error: "Confirm the checklist before publishing." }),
])).use(UI).mount(bare);
