import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3TagInput } from "../../src/index";

// J3TagInput states from C1 inventory row 12 in a 234 px cell matching v1.38's States card at 1440 px.
const cell = (child: unknown) => h("div", { class: "cell", style: "width: 234px" }, [child as never]);

const liveTags = ref<string[]>(["Review", "Draft"]);
const suggestionTags = ref<string[]>(["theme"]);
const overflowTags = ref<string[]>([]);
const overflowSuggestions = Array.from({ length: 24 }, (_, i) => `option-${String(i + 1).padStart(2, "0")}`);

const target = document.body.appendChild(document.createElement("section"));
target.id = "tag-inputs";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; gap: 24px; padding: 8px; justify-items: start" }, [
    cell(h(J3TagInput, { class: "ti-empty", label: "Labels", modelValue: [] })),
    cell(h(J3TagInput, { class: "ti-populated", label: "Labels", modelValue: ["Review", "Draft"] })),
    cell(h(J3TagInput, { class: "ti-wrapped", label: "Labels", modelValue: ["Review", "Draft", "Release"] })),
    cell(h(J3TagInput, { class: "ti-disabled", label: "Labels", modelValue: ["Review", "Draft"], disabled: true })),
    cell(h(J3TagInput, { class: "ti-readonly", label: "Labels", modelValue: ["Review"], readonly: true })),
    cell(h(J3TagInput, { class: "ti-invalid", label: "Labels", modelValue: [], error: "Add at least one label." })),
    cell(h(J3TagInput, { class: "ti-placeholder", label: "Labels", modelValue: [], placeholder: "Add a label" })),
  ]),
  h("div", { id: "journey", style: "width: 260px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3TagInput, {
      class: "j-live",
      label: "Labels",
      placeholder: "Add a label",
      modelValue: liveTags.value,
      "onUpdate:modelValue": (next: string[]) => { liveTags.value = next; },
    }),
    h("output", { id: "live-value" }, liveTags.value.join(",")),
    h(J3TagInput, {
      class: "j-suggestions",
      label: "Suggested",
      placeholder: "Type to filter",
      modelValue: suggestionTags.value,
      suggestions: ["tokens", "tools", "theme", "Vue", "docs"],
      "onUpdate:modelValue": (next: string[]) => { suggestionTags.value = next; },
    }),
    h("output", { id: "suggested-value" }, suggestionTags.value.join(",")),
    h(J3TagInput, { class: "j-disabled", label: "Disabled", modelValue: ["Locked"], disabled: true }),
    h(J3Field, { label: "Project tags", hint: "Separate with Enter.", required: true }, () =>
      h(J3TagInput, { class: "j-in-field", modelValue: ["alpha"], suggestions: ["alpha", "beta", "gamma"] })),
    h(J3Fieldset, { legend: "Archived", disabled: true }, () =>
      h(J3Field, { label: "Legacy" }, () => h(J3TagInput, { class: "j-in-fieldset", modelValue: ["v4"] }))),
    h(J3TagInput, {
      class: "j-overflow",
      label: "Overflow suggestions",
      placeholder: "Type option",
      modelValue: overflowTags.value,
      suggestions: overflowSuggestions,
      "onUpdate:modelValue": (next: string[]) => { overflowTags.value = next; },
    }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  h("div", { id: "reflow", style: "width: 200px; display: grid; gap: 12px; padding: 8px; box-sizing: border-box" }, [
    h(J3TagInput, {
      class: "ti-long-tag",
      label: "Long tag",
      modelValue: ["superlongunbrokentagnamewithoutanyspaces1234567890"],
    }),
  ]),
])).use(UI).mount(target);
