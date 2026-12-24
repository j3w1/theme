import { createApp, h, reactive } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3Switch, type J3SwitchProps } from "../../src/index";

// The J3Switch states from the C1 inventory (row 16) with v1.38's specimen labels, each bound with v-model so real
// presses and keys change them; every update is recorded in window.switchEvents. Also J3Switch inside a J3Field, inside
// a disabled J3Fieldset, under a reduced-motion provider, and a keyboard journey. window.setSwitchLoading turns a busy
// switch's loading on or off. #bare-switches holds a busy switch and an ordinary one mounted with no J3Provider at all.
const events: string[] = [];
(window as unknown as { switchEvents: string[] }).switchEvents = events;
const values = reactive<Record<string, boolean>>({
  on: true, off: false, disabled: true, busy: true, field: false, fieldset: true, reduced: true, "journey-a": false, "journey-b": true, "bare-off": false,
});
const loading = reactive<Record<string, boolean>>({ busy: true });
(window as unknown as { setSwitchLoading: (id: string, value: boolean) => void }).setSwitchLoading = (id, value) => {
  loading[id] = value;
};
const toggle = (id: string, props: J3SwitchProps = {}) => h(J3Switch, {
  "data-id": id, ...props, ...(id in loading ? { loading: loading[id] } : {}), modelValue: values[id],
  "onUpdate:modelValue": (value: boolean) => { events.push(`${id}:${value}`); values[id] = value; },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "switches";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 8px" }, [
    toggle("on", { label: "Enabled" }),
    toggle("off", { label: "Paused" }),
    toggle("disabled", { label: "Locked", disabled: true }),
    toggle("busy", { label: "Syncing", loading: true }),
  ]),
  // A247, A250: rows directly under each other in a narrow column: one line, a label that wraps and holds a long word, one line.
  h("div", { id: "rows", style: "width: 180px; display: grid; justify-items: start" }, [
    h(J3Switch, { "data-id": "row-first", label: "Exports" }),
    h(J3Switch, { "data-id": "row-long", label: "Publish tokens.resolved.json for every exported package" }),
    h(J3Switch, { "data-id": "row-last", label: "Digests" }),
  ]),
  h("div", { id: "wired", style: "width: 320px; display: grid; gap: 16px; padding: 8px" }, [
    h(J3Field, { id: "field-wrap", label: "Auto-save", hint: "Saves every change." }, () => toggle("field")),
    h(J3Fieldset, { id: "locked", legend: "Locked", disabled: true }, () => toggle("fieldset", { label: "Strict dark-only check" })),
  ]),
  h(J3Provider, { motion: "reduce" }, () => h("div", { style: "padding: 8px" }, [toggle("reduced", { label: "Syncing", loading: true })])),
  h("div", { id: "journey", style: "display: grid; justify-items: start; gap: 8px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    toggle("journey-a", { label: "Strict dark-only check" }),
    h(J3Switch, { "data-id": "journey-off", label: "Locked", disabled: true }),
    toggle("journey-b", { label: "Verbose token log" }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
])).use(UI).mount(target);

const bare = document.body.appendChild(document.createElement("section"));
bare.id = "bare-switches";
createApp(() => h("div", { style: "padding: 8px" }, [
  h(J3Switch, { "data-id": "bare-busy", label: "Syncing", loading: true, modelValue: true }),
  toggle("bare-off", { label: "Paused" }),
])).use(UI).mount(bare);
