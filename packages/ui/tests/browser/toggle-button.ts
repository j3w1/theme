import { createApp, defineComponent, h, ref } from "vue";
import UI, { J3Button, J3ButtonGroup, J3PlatformMark, J3Provider, J3ToggleButton } from "../../src/index";

document.getElementById("app")!.hidden = true;
const target = document.body.appendChild(document.createElement("main"));
const checked = ref(false);
const activations = ref(0);
const pinned = ref(false);
const saved = ref(false);
const kept = ref(false);
const action = ref("");
const click = (name: string) => () => { action.value = name; };
createApp(() => h(J3Provider, { style: "display:grid; justify-items:start; gap:16px; padding:16px" }, () => [
  h(J3ToggleButton, { label: "Check", modelValue: checked.value, "onUpdate:modelValue": (v: boolean) => { checked.value = v; },
    onClick: () => { activations.value++; } }),
  h(J3ToggleButton, { label: "Locked", disabled: true, variant: "danger" }),
  h(J3ButtonGroup, { label: "History" }, () => [
    h(J3Button, { onClick: click("Back") }, () => "Back"),
    h(J3Button, { disabled: true, onClick: click("Next") }, () => "Next"),
    h(J3Button, { loading: true, onClick: click("Reload") }, () => "Reload"),
    h(J3ToggleButton, { label: "Pin", modelValue: true }),
  ]),
  h(J3ButtonGroup, { label: "Draft" }, () => [
    h(J3Button, null, () => "Undo"),
    h(J3Button, null, () => "Redo"),
    h(J3Button, { variant: "primary" }, () => "Save"),
  ]),
  h("output", { "data-activations": activations.value }, action.value),
  h(J3ToggleButton, { icon: "save", "aria-label": "Keep", modelValue: kept.value,
    "onUpdate:modelValue": (v: boolean) => { kept.value = v; } }),
  h(J3ButtonGroup, { label: "Files" }, () => [
    h(J3ToggleButton, { icon: "save", "aria-label": "Keep file", modelValue: saved.value,
      "onUpdate:modelValue": (v: boolean) => { saved.value = v; } }),
    h(J3ToggleButton, { icon: "save", "aria-label": "Keep locked file", modelValue: true, disabled: true }),
    h(J3ToggleButton, { label: "Publish", variant: "primary", modelValue: true }),
  ]),
  h(J3ToggleButton, { label: "Share", variant: "primary", modelValue: true }),
  h(J3ButtonGroup, { label: "Read only" }, () => [
    h(J3Button, null, () => "Start"),
    h(J3ToggleButton, { label: "Fixed", disabled: true, modelValue: true }),
    h(J3Button, { variant: "primary", disabled: true }, () => "Send"),
    h(J3Button, null, () => "End"),
  ]),
  h(J3Provider, { motion: "reduce" }, () => h(J3ButtonGroup, { label: "Quiet" }, () => [
    h(J3Button, null, () => "First"),
    h(J3ToggleButton, { label: "Quiet toggle" }),
  ])),
])).use(UI).mount(target);

// #306: a slotted component that changes its own text, beside the action it must not push.
export function mountLiveLabel() {
  const host = document.body.appendChild(document.createElement("section"));
  const text = ref("Pin");
  const on = ref(false);
  const Live = defineComponent(() => () => h("span", text.value));
  createApp(() => h(J3ButtonGroup, { label: "Live", style: "--mono: sans-serif" }, () => [
    h(J3ToggleButton, { modelValue: on.value, "onUpdate:modelValue": (v: boolean) => { on.value = v; } }, () => h(Live)),
    h(J3Button, null, () => "After"),
  ])).use(UI).mount(host);
  return (next: string) => { text.value = next; };
}

// Also exercise the default group and toggle without a provider or layout wrapper.
const bare = document.body.appendChild(document.createElement("section"));
createApp(() => [
  h(J3ToggleButton, { label: "Unwrapped" }),
  h(J3ButtonGroup, { label: "Orders" }, () => [
    h(J3Button, null, () => "Approve pending orders"),
    h(J3ToggleButton, { label: "Reassign current request" }),
    h(J3Button, null, () => "Add to drafts for later"),
  ]),
  h(J3ButtonGroup, { label: "Pins", style: "--mono: sans-serif" }, () => [
    h(J3ToggleButton, { label: "Pin draft", modelValue: pinned.value, "onUpdate:modelValue": (v: boolean) => { pinned.value = v; } }),
    h(J3ToggleButton, { modelValue: pinned.value }, () => h("span", "Pin message")),
    h(J3Button, null, () => "Move"),
  ]),
  h(J3ButtonGroup, { label: "Approvals" }, () => [
    h(J3Button, null, () => "First"),
    h(J3ToggleButton, { label: "Review pending approvals assigned to the publishing team" }),
    h(J3Button, null, () => "Last"),
  ]),
  h(J3ButtonGroup, { label: "References" }, () => [
    h(J3Button, null, () => "Previous"),
    h(J3Button, { icon: "save" }, () => "SavePublishingTeamApprovalReferenceWithoutWordBreaks"),
  ]),
  // #430 reviews a3 and a4: a built-in and a custom 16 px icon beside grouped text.
  h(J3ButtonGroup, { label: "Icon members" }, () => [
    h(J3Button, { icon: "save" }, () => "Store"),
    h(J3Button, null, {
      icon: () => h("svg", { class: "own-glyph", width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": "true" },
        h("rect", { width: 16, height: 16, fill: "currentColor" })),
      default: () => "Custom",
    }),
  ]),
  h(J3ButtonGroup, { label: "Sources" }, () => ["1688", "wechat"].map(platform =>
    h(J3ToggleButton, { "aria-label": platform, modelValue: true }, () => h(J3PlatformMark, { platform })))),
]).use(UI).mount(bare);
