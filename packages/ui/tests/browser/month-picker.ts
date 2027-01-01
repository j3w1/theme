import { createApp, h, reactive } from "vue";
import UI, {
  J3Field,
  J3MonthPicker,
  J3Provider,
  type J3MonthPickerValue,
  type J3MonthSpan,
} from "../../src/index";

const state = reactive({
  empty: [] as string[],
  chosen: ["2026-10", "2026-11", "2026-12"] as string[],
  span: { start: "2026-11", end: "2027-01" } as J3MonthSpan,
  invalid: [] as string[],
  single: "2026-12",
  limited: ["2026-01"] as string[],
  fieldMonths: ["2026-11", "2026-12"] as string[],
});

const events: string[] = [];
(window as unknown as { monthPickerEvents: string[] }).monthPickerEvents = events;

const target = document.body.appendChild(document.createElement("section"));
target.id = "month-pickers";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { id: "mp-states", style: "display: grid; justify-items: start; gap: 16px; padding: 16px" }, [
      h("div", { id: "mp-empty" }, [
        h(J3MonthPicker, {
          label: "Empty months",
          name: "empty-months",
          modelValue: state.empty,
          "onUpdate:modelValue": (v: J3MonthPickerValue) => {
            state.empty = Array.isArray(v) ? [...v] : [];
            events.push(`empty:${state.empty.join(",")}`);
          },
        }),
      ]),
      h("div", { id: "mp-chosen" }, [
        h(J3MonthPicker, {
          label: "Billing months",
          name: "billing-months",
          modelValue: state.chosen,
          "onUpdate:modelValue": (v: J3MonthPickerValue) => {
            state.chosen = Array.isArray(v) ? [...v] : [];
            events.push(`chosen:${state.chosen.join(",")}`);
          },
        }),
      ]),
      h("div", { id: "mp-span" }, [
        h(J3MonthPicker<"span">, {
          mode: "span",
          label: "Reporting span",
          name: "reporting-span",
          modelValue: state.span,
          "onUpdate:modelValue": (v: J3MonthSpan) => {
            state.span = v;
            events.push(`span:${state.span.start}..${state.span.end}`);
          },
        }),
      ]),
      h("div", { id: "mp-invalid" }, [
        h(J3MonthPicker, {
          label: "Required months",
          required: true,
          error: "Choose at least one month.",
          modelValue: state.invalid,
          "onUpdate:modelValue": (v: J3MonthPickerValue) => {
            state.invalid = Array.isArray(v) ? [...v] : [];
          },
        }),
      ]),
      h("div", { id: "mp-single" }, [
        h(J3MonthPicker<"single">, {
          mode: "single",
          label: "Statement month",
          name: "statement-month",
          modelValue: state.single,
          "onUpdate:modelValue": (v: string) => {
            state.single = v;
            events.push(`single:${state.single}`);
          },
        }),
      ]),
      h("div", { id: "mp-limited" }, [
        h(J3MonthPicker, {
          label: "Available months",
          min: "2026-01",
          max: "2027-06",
          disabledMonths: ["2026-03", "2026-11"],
          modelValue: state.limited,
          "onUpdate:modelValue": (v: J3MonthPickerValue) => {
            state.limited = Array.isArray(v) ? [...v] : [];
            events.push(`limited:${state.limited.join(",")}`);
          },
        }),
      ]),
      h("div", { id: "mp-disabled" }, [
        h(J3MonthPicker, {
          label: "Locked months",
          disabled: true,
          modelValue: ["2026-12"],
        }),
      ]),
      h("div", { id: "mp-field" }, [
        h(J3Field, { label: "Field billing months", hint: "Select one or more months." }, () =>
          h(J3MonthPicker, {
            modelValue: state.fieldMonths,
            "onUpdate:modelValue": (v: J3MonthPickerValue) => {
              state.fieldMonths = Array.isArray(v) ? [...v] : [];
            },
          }),
        ),
      ]),
    ]),
  ]),
)
  .use(UI)
  .mount(target);
