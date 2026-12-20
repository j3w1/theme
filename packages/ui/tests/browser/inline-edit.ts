import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3InlineEdit, J3Provider } from "../../src/index";

// J3InlineEdit states from C1 inventory row 13 in a 234 px cell (and 420 px for with-origin editing) matching v1.38.
const cell = (child: unknown, width = 234) => h("div", { class: "cell", style: `width: ${width}px` }, [child as never]);

const liveValue = ref("Release");
const events = ref<string[]>([]);
const validatedValue = ref("Release");
const fieldValue = ref("main");

const target = document.body.appendChild(document.createElement("section"));
target.id = "inline-edits";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; gap: 24px; padding: 8px; justify-items: start" }, [
    cell(h(J3InlineEdit, { class: "ie-read", label: "Name", modelValue: "Release" })),
    cell(h(J3InlineEdit, { class: "ie-editing", label: "Name", modelValue: "Release", editing: true })),
    cell(h(J3InlineEdit, { class: "ie-disabled", label: "Name", modelValue: "Release", disabled: true })),
    cell(h(J3InlineEdit, { class: "ie-readonly", label: "Name", modelValue: "Release", readonly: true })),
    cell(h(J3InlineEdit, { class: "ie-invalid", label: "Name", modelValue: "Release", editing: true, error: "Name already taken." })),
    cell(h(J3InlineEdit, { class: "ie-origin-read", label: "Product name", origin: "Workspace", lang: "en", modelValue: "theme-renovation" }), 420),
    cell(h(J3InlineEdit, { class: "ie-origin-edit", label: "Product name", origin: "Workspace", lang: "en", modelValue: "theme-renovation", editing: true }), 420),
  ]),
  h("div", { id: "journey", style: "width: 320px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3InlineEdit, {
      class: "j-live",
      label: "Name",
      modelValue: liveValue.value,
      "onUpdate:modelValue": (next: string) => { liveValue.value = next; },
      onSave: (next: string) => { events.value = [...events.value, `save:${next}`]; },
      onCancel: () => { events.value = [...events.value, "cancel"]; },
    }),
    h("output", { id: "live-value" }, liveValue.value),
    h("output", { id: "live-events" }, events.value.join("|")),
    h(J3InlineEdit, {
      class: "j-validated",
      label: "Code",
      required: true,
      maxLength: 8,
      modelValue: validatedValue.value,
      "onUpdate:modelValue": (next: string) => { validatedValue.value = next; },
    }),
    h(J3InlineEdit, { class: "j-disabled", label: "Locked", modelValue: "Release", disabled: true }),
    h(J3Field, { label: "Release branch", hint: "Default target.", required: true }, () =>
      h(J3InlineEdit, {
        class: "j-in-field",
        modelValue: fieldValue.value,
        "onUpdate:modelValue": (next: string) => { fieldValue.value = next; },
      })),
    h(J3Fieldset, { legend: "Archived", disabled: true }, () =>
      h(J3Field, { label: "Legacy" }, () => h(J3InlineEdit, { class: "j-in-fieldset", modelValue: "v4" }))),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  h("div", { id: "reflow", style: "width: 200px; display: grid; gap: 12px; padding: 8px; box-sizing: border-box" }, [
    h(J3InlineEdit, {
      class: "rf-read-long",
      label: "Long identifier",
      origin: "LongOriginSourceName",
      modelValue: "superlongunbrokenproductidentifierwithoutspaces1234567890",
    }),
    h(J3InlineEdit, {
      class: "rf-edit-narrow",
      label: "Long identifier",
      modelValue: "superlongunbrokenproductidentifierwithoutspaces1234567890",
      editing: true,
    }),
    h(J3InlineEdit, {
      class: "rf-edit-origin",
      label: "Long identifier",
      origin: "Workspace",
      modelValue: "superlongunbrokenproductidentifierwithoutspaces1234567890",
      editing: true,
    }),
  ]),
])).use(UI).mount(target);
