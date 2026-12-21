import { createApp, h, reactive } from "vue";
import UI, { J3DatePicker, J3Field, J3Fieldset, J3Provider } from "../../src/index";

const state = reactive({
  chosen: "2026-12-12",
  empty: "",
  invalid: "2026-12-12",
  disabled: "2026-12-12",
  readonly: "2026-12-12",
  withTimeDate: "2026-12-10",
  withTimeClock: "08:30",
  fieldDate: "2026-12-12",
  fieldTime: "09:30",
  fieldsetDate: "2026-12-12",
  focusDate: "2026-12-12",
  wrappedFormDate: "2026-12-12",
  extFormDate: "",
});

const events: string[] = [];
const formSubmits: { layout: string; value: string | null }[] = [];
(window as unknown as { datePickerEvents: string[] }).datePickerEvents = events;
(window as unknown as { datePickerFormSubmits: { layout: string; value: string | null }[] }).datePickerFormSubmits =
  formSubmits;

const target = document.body.appendChild(document.createElement("section"));
target.id = "date-pickers";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 16px" }, [
      h("button", { id: "before-chosen", type: "button" }, "Before chosen"),
      h("div", { id: "dp-chosen" }, [
        h(J3DatePicker, {
          label: "Release date",
          modelValue: state.chosen,
          min: "2026-12-01",
          max: "2026-12-31",
          "onUpdate:modelValue": (v: string) => {
            state.chosen = v;
            events.push(`chosen:${v}`);
          },
          onValidity: (ok: boolean) => {
            events.push(`chosen-valid:${ok}`);
          },
        }),
      ]),
      h("div", { id: "dp-empty" }, [
        h(J3DatePicker, {
          label: "All dates",
          modelValue: state.empty,
          "onUpdate:modelValue": (v: string) => {
            state.empty = v;
            events.push(`empty:${v}`);
          },
        }),
      ]),
      h("div", { id: "dp-invalid" }, [
        h(J3DatePicker, {
          label: "Release date",
          modelValue: state.invalid,
          error: "Enter a valid date.",
          "onUpdate:modelValue": (v: string) => {
            state.invalid = v;
          },
        }),
      ]),
      h("div", { id: "dp-disabled" }, [
        h(J3DatePicker, {
          label: "Release date",
          modelValue: state.disabled,
          disabled: true,
        }),
      ]),
      h("div", { id: "dp-readonly" }, [
        h(J3DatePicker, {
          label: "Fixed date",
          modelValue: state.readonly,
          readonly: true,
        }),
      ]),
      h("button", { id: "before-with-time", type: "button" }, "Before with time"),
      h("div", { id: "dp-with-time" }, [
        h(J3DatePicker, {
          label: "Release window",
          modelValue: state.withTimeDate,
          time: state.withTimeClock,
          min: "2026-12-01",
          max: "2026-12-31",
          "onUpdate:modelValue": (v: string) => {
            state.withTimeDate = v;
            events.push(`time-date:${v}`);
          },
          "onUpdate:time": (v: string) => {
            state.withTimeClock = v;
            events.push(`time-clock:${v}`);
          },
        }),
      ]),
    ]),
    h("div", { id: "wired", style: "display: grid; gap: 16px; width: 320px; padding: 16px" }, [
      h(J3Field, { id: "field-wrap", label: "Deploy date", hint: "ISO date.", required: true }, () =>
        h(J3DatePicker, {
          label: "Deploy date",
          modelValue: state.fieldDate,
          time: state.fieldTime,
          "onUpdate:modelValue": (v: string) => {
            state.fieldDate = v;
          },
          "onUpdate:time": (v: string) => {
            state.fieldTime = v;
          },
        }),
      ),
      h(J3Fieldset, { id: "fieldset-wrap", legend: "Archived", disabled: true }, () =>
        h(J3DatePicker, { label: "Locked date", modelValue: state.fieldsetDate, time: "10:00" }),
      ),
    ]),
    h("div", { id: "focus-bench", style: "display: flex; align-items: center; gap: 16px; padding: 16px" }, [
      h("button", { id: "before-dp", type: "button" }, "Before"),
      h("div", { id: "dp-focus" }, [
        h(J3DatePicker, {
          label: "Focus target",
          modelValue: state.focusDate,
          "onUpdate:modelValue": (v: string) => {
            state.focusDate = v;
          },
        }),
      ]),
      h("button", { id: "after-dp", type: "button" }, "After"),
    ]),
    h("div", { id: "form-bench", style: "display: grid; gap: 16px; padding: 16px" }, [
      h(
        "form",
        {
          id: "dp-wrapped-form",
          onSubmit: (e: Event) => {
            e.preventDefault();
            formSubmits.push({
              layout: "wrapped",
              value: new FormData(e.target as HTMLFormElement).get("wrapped_date") as string | null,
            });
          },
        },
        [
          h(J3DatePicker, {
            label: "Wrapped ship date",
            name: "wrapped_date",
            required: true,
            modelValue: state.wrappedFormDate,
            "onUpdate:modelValue": (v: string) => {
              state.wrappedFormDate = v;
            },
          }),
          h("button", { type: "submit" }, "Submit wrapped"),
        ],
      ),
      h(
        "form",
        {
          id: "dp-ext-form",
          onSubmit: (e: Event) => {
            e.preventDefault();
            formSubmits.push({
              layout: "external",
              value: new FormData(e.target as HTMLFormElement).get("ext_date") as string | null,
            });
          },
        },
        [h("button", { type: "submit" }, "Submit external")],
      ),
      h("div", { id: "dp-ext-host" }, [
        h(J3DatePicker, {
          label: "External due date",
          name: "ext_date",
          form: "dp-ext-form",
          required: true,
          modelValue: state.extFormDate,
          "onUpdate:modelValue": (v: string) => {
            state.extFormDate = v;
          },
        }),
      ]),
    ]),
  ]),
)
  .use(UI)
  .mount(target);
