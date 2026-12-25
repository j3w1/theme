import { createApp, h, ref } from "vue";
import UI, { J3ColorField, J3Field, J3Fieldset, J3Provider, J3Stack } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "color-fields";
target.style.cssText = "padding: 24px; max-width: 640px";
document.getElementById("app")?.setAttribute("hidden", "");

const restColour = ref<string | undefined>("#f73f35");
const opacityColour = ref<string | undefined>("#f73f35");
const swatchesColour = ref<string | undefined>("#82b4ff");
const fieldColour = ref<string | undefined>("#ffa2a7");
const formColour = ref<string | undefined>("#f73f35");
const formSubmitted = ref("");
const swatchesFormColour = ref<string | undefined>(undefined);
const swatchesFormSubmitted = ref("");

createApp(() =>
  h(J3Provider, null, () =>
    h(J3Stack, { gap: 20 }, () => [
      h("button", { id: "before-cf", type: "button" }, "Anchor"),
      h("div", { id: "cf-rest" }, [
        h(J3ColorField, {
          label: "Accent",
          modelValue: restColour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            restColour.value = next;
          },
        }),
        h("output", { id: "cf-rest-out" }, restColour.value),
      ]),
      h("div", { id: "cf-invalid" }, [
        h(J3ColorField, { label: "Accent", modelValue: "#F00" }),
      ]),
      h("div", { id: "cf-disabled" }, [
        h(J3ColorField, { label: "Accent", modelValue: "#f73f35", disabled: true }),
      ]),
      h("div", { id: "cf-readonly" }, [
        h(J3ColorField, { label: "Accent", modelValue: "#f73f35", readonly: true }),
      ]),
      h("div", { id: "cf-opacity" }, [
        h(J3ColorField, {
          label: "Overlay",
          opacity: true,
          modelValue: opacityColour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            opacityColour.value = next;
          },
        }),
        h("output", { id: "cf-opacity-out" }, opacityColour.value),
      ]),
      h("div", { id: "cf-swatches-only" }, [
        h(J3ColorField, {
          label: "Palette",
          swatchesOnly: true,
          modelValue: swatchesColour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            swatchesColour.value = next;
          },
        }),
        h("output", { id: "cf-swatches-out" }, swatchesColour.value),
      ]),
      h("div", { id: "cf-field" }, [
        h(J3Field, { label: "Series colour", hint: "Choose a swatch or hex.", required: true }, () =>
          h(J3ColorField, {
            modelValue: fieldColour.value,
            "onUpdate:modelValue": (next: string | undefined) => {
              fieldColour.value = next;
            },
          }),
        ),
      ]),
      h("div", { id: "cf-fieldset" }, [
        h(J3Fieldset, { legend: "Locked theme", disabled: true }, () =>
          h(J3Field, { label: "Accent" }, () => h(J3ColorField, { modelValue: "#f73f35" })),
        ),
      ]),
      h(
        "form",
        {
          id: "cf-form",
          onSubmit: (event: Event) => {
            event.preventDefault();
            const fd = new FormData(event.currentTarget as HTMLFormElement);
            formSubmitted.value = String(fd.get("accent") ?? "");
          },
        },
        [
          h(J3ColorField, {
            label: "Form accent",
            name: "accent",
            required: true,
            modelValue: formColour.value,
            "onUpdate:modelValue": (next: string | undefined) => {
              formColour.value = next;
            },
          }),
          h("button", { id: "cf-form-submit", type: "submit" }, "Submit"),
          h("button", { id: "cf-form-reset", type: "reset" }, "Reset"),
          h("output", { id: "cf-form-out" }, formSubmitted.value),
        ],
      ),
      h(
        "form",
        {
          id: "cf-swatches-form",
          onSubmit: (event: Event) => {
            event.preventDefault();
            const fd = new FormData(event.currentTarget as HTMLFormElement);
            swatchesFormSubmitted.value = String(fd.get("sw") ?? "");
          },
        },
        [
          h(J3ColorField, {
            label: "Form palette",
            name: "sw",
            swatchesOnly: true,
            required: true,
            modelValue: swatchesFormColour.value,
            "onUpdate:modelValue": (next: string | undefined) => {
              swatchesFormColour.value = next;
            },
          }),
          h("button", { id: "cf-swatches-form-submit", type: "submit" }, "Submit swatches"),
          h("output", { id: "cf-swatches-form-out" }, swatchesFormSubmitted.value),
        ],
      ),
    ]),
  ),
)
  .use(UI)
  .mount(target);
