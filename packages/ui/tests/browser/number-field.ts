import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3NumberField, J3Provider } from "../../src/index";

// The J3NumberField states from the C1 inventory (row 10) with v1.38's States card specimen: "Workers", 0 to 10, at 5
// (Default), at 0 (At min, − faded) and disabled, plus read-only, at max and a field to drive. Each sits in a 234 px
// cell like the v1.38 state cells at 1440 px; the number field sizes itself to its parts there too.
const cell = (child: unknown) => h("div", { class: "cell", style: "width: 234px" }, [child as never]);
const field = (id: string, props: Record<string, unknown>) => cell(h(J3NumberField, { class: id, label: "Workers", min: 0, max: 10, modelValue: 5, ...props }));

// The keyboard journey's value is live, so each step shows in the model.
const workers = ref(5);
const form = ref<HTMLFormElement>();
const formField = ref<{ increment(): void; decrement(): void }>();
const formMax = ref(10);
const formStep = ref(2);
const formModel = ref<number | undefined>(undefined);
const submitted = ref<string[]>([]);
const retries = ref(50);
const validity = ref<boolean[]>([]);

const target = document.body.appendChild(document.createElement("section"));
target.id = "number-fields";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; gap: 24px; padding: 8px; justify-items: start" }, [
    field("nf-default", {}),
    field("nf-min", { modelValue: 0 }),
    field("nf-max", { modelValue: 10 }),
    field("nf-disabled", { disabled: true }),
    field("nf-readonly", { readonly: true }),
    field("nf-error", { error: "Too many for this plan." }),
  ]),
  h("div", { id: "journey", style: "width: 260px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3NumberField, {
      class: "j-workers", label: "Workers", min: 0, max: 10, modelValue: workers.value, "onUpdate:modelValue": (value: number) => { workers.value = value; },
      onValidity: (valid: boolean) => { validity.value = [...validity.value, valid]; },
    }),
    h("output", { id: "workers-value" }, String(workers.value)),
    h("output", { id: "validity" }, validity.value.join("|")),
    h(J3NumberField, { class: "j-disabled", label: "Locked", min: 0, max: 10, modelValue: 5, disabled: true }),
    h(J3Field, { label: "Retries", hint: "Steps of 5.", required: true }, () => h(J3NumberField, {
      class: "j-retries", min: 0, max: 100, step: 5, modelValue: retries.value, "onUpdate:modelValue": (value: number) => { retries.value = value; },
    })),
    h("output", { id: "retries-value" }, String(retries.value)),
    h(J3Fieldset, { legend: "Archived", disabled: true }, () => h(J3Field, { label: "Old" }, () => h(J3NumberField, { class: "j-archived", min: 0, max: 10, modelValue: 1 }))),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  field("nf-aria", { label: undefined, "aria-label": "Workers via ARIA" }),
  h("span", { id: "nf-label" }, "Workers by reference"),
  field("nf-ref", { label: undefined, "aria-labelledby": "nf-label" }),
  h("form", { ref: form, onSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitted.value.push(String(new FormData(event.target as HTMLFormElement).get("workers")));
  } }, [
    h(J3NumberField, {
      ref: formField,
      name: "workers", label: "Team size", min: 0, max: formMax.value, step: formStep.value,
      ...(formModel.value === undefined ? {} : {
        modelValue: formModel.value,
        "onUpdate:modelValue": (value: number) => {
          formModel.value = value;
          if (form.value?.hasAttribute("data-submit-on-model")) form.value.requestSubmit();
        },
      }),
      onInput() {
        if (form.value?.hasAttribute("data-submit-on-input")) form.value.requestSubmit();
      },
      onValidity() {
        if (form.value?.hasAttribute("data-submit-on-validity")) form.value.requestSubmit();
      },
    }),
    h("button", { type: "submit" }, "Submit"),
    h("output", { id: "submitted" }, submitted.value.join("|")),
  ]),
  h("div", { id: "form-parent-controls" }, [
    h("button", { id: "form-bind-model", type: "button", onClick: () => { formStep.value = 1; formMax.value = 10; formModel.value = 2; } }, "Bind model"),
    h("button", { id: "form-widen-and-set", type: "button", onClick: () => { formMax.value = 20; formModel.value = 4; } }, "Widen and set"),
    h("button", { id: "form-increment-and-submit", type: "button", onClick: () => { formField.value?.increment(); form.value?.requestSubmit(); } }, "Increment and submit"),
  ]),
])).use(UI).mount(target);
