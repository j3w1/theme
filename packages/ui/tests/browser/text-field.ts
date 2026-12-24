import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3Textarea, J3TextField } from "../../src/index";

// The J3TextField and J3Textarea states from the C1 inventory (rows 8 and 9) with v1.38's state specimens: "Repository" /
// "theme" for the text field and "Notes" for the textarea, each 234 px wide like the v1.38 state cells at 1440 px.
const cell = (child: unknown) => h("div", { class: "cell", style: "width: 234px" }, [child as never]);
const field = (id: string, props: Record<string, unknown>) => cell(h(J3TextField, { class: id, label: "Repository", modelValue: "theme", ...props }));
const area = (id: string, props: Record<string, unknown>) => cell(h(J3Textarea, { class: id, label: "Notes", ...props }));

// The keyboard journey's values are live, so typing shows in the model.
const typed = ref("");
const notes = ref("");
const submitted = ref<string[]>([]);
// #236: two fields whose loading starts and ends together.
const checking = ref(false);

const drafts = ref([
  { id: "trim-lazy", lazy: true, accept: true },
  { id: "trim", lazy: false, accept: true },
  { id: "declined", lazy: false, accept: false },
].map(field => ({ ...field, value: "", updates: [] as string[] })));

const target = document.body.appendChild(document.createElement("section"));
target.id = "text-fields";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; gap: 24px; padding: 8px; justify-items: start" }, [
    field("tf-rest", {}),
    field("tf-readonly", { readonly: true }),
    field("tf-invalid", { error: "Lowercase letters only." }),
    field("tf-busy", { loading: true }),
    field("tf-disabled", { disabled: true }),
    field("tf-placeholder", { modelValue: "", placeholder: "name" }),
    field("tf-clearable", { clearable: true }),
    area("ta-rest", { modelValue: "Plain notes." }),
    area("ta-readonly", { modelValue: "Immutable log.", readonly: true }),
    area("ta-invalid", { modelValue: "", error: "Summary required." }),
    area("ta-placeholder", { modelValue: "", placeholder: "What changed" }),
    area("ta-disabled", { modelValue: "Locked text.", disabled: true }),
    area("ta-long", { modelValue: Array.from({ length: 12 }, (_, index) => `Line ${index + 1}`).join("\n") }),
  ]),
  // The keyboard journey: a field to type in, a read-only one, a disabled one (skipped), a clearable one (input, then
  // its clear ×), a textarea, then the same inside J3Field and a disabled J3Fieldset.
  h("div", { id: "journey", style: "width: 260px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3TextField, { class: "j-typed", label: "Typed", modelValue: typed.value, "onUpdate:modelValue": (value: string) => { typed.value = value; } }),
    h("output", { id: "typed-value" }, typed.value),
    h(J3TextField, { class: "j-readonly", label: "Read-only", modelValue: "theme", readonly: true }),
    h(J3TextField, { class: "j-disabled", label: "Disabled", modelValue: "theme", disabled: true }),
    h(J3TextField, { class: "j-clearable", label: "Clearable", modelValue: "theme", clearable: true }),
    h(J3Textarea, {
      class: "j-notes", label: "Notes", modelValue: notes.value, "onUpdate:modelValue": (value: string) => { notes.value = value; },
      onSubmit: (value: string) => { submitted.value = [...submitted.value, value]; },
    }),
    h("output", { id: "notes-value" }, notes.value),
    h("output", { id: "submitted" }, submitted.value.join("|")),
    h(J3Field, { label: "Release tag", hint: "Pushed with the release.", required: true }, () => h(J3TextField, { class: "j-tag", modelValue: "v5.0.0" })),
    h(J3Field, { label: "Release summary", error: "Summary required." }, () => h(J3Textarea, { class: "j-summary", modelValue: "" })),
    h(J3Fieldset, { legend: "Archived", disabled: true }, () => h(J3Field, { label: "Old tag" }, () => h(J3TextField, { class: "j-archived", modelValue: "v4.0.0" }))),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  // A clearable control inside a J3Field, after the journey: its clear × is named by the field's label.
  h("div", { id: "in-field", style: "width: 260px; padding: 8px" }, [
    h(J3Field, { label: "Release name" }, () => h(J3TextField, { class: "f-clearable", modelValue: "Lyon", clearable: true })),
  ]),
  h("div", { id: "busy-live", style: "width: 260px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "busy-toggle", type: "button", onClick: () => { checking.value = !checking.value; } }, "Check"),
    h(J3TextField, { class: "b-alone", label: "Handle", modelValue: "lyon", loading: checking.value }),
    h(J3Field, { class: "b-field", label: "Project", hint: "Lowercase letters." }, () => h(J3TextField, { class: "b-inner", modelValue: "theme", loading: checking.value })),
  ]),
  ...drafts.value.map(draft => h("div", { id: draft.id, style: "width: 260px" }, [
    h(J3TextField, {
      label: draft.id, clearable: true, modelValue: draft.value, modelModifiers: { trim: true, lazy: draft.lazy },
      "onUpdate:modelValue": (value: string) => {
        draft.updates.push(value);
        if (draft.accept) draft.value = value;
      },
    }),
    h("output", JSON.stringify(draft.updates)),
  ])),
])).use(UI).mount(target);
