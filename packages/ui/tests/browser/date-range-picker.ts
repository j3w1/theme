import { createApp, h, reactive } from "vue";
import UI, {
  J3DatePicker,
  J3DateRangePicker,
  J3Field,
  J3Provider,
  type J3DateRangeValue,
} from "../../src/index";

const state = reactive({
  chosen: { start: "2026-12-10", end: "2026-12-16" } as J3DateRangeValue,
  empty: { start: "", end: "" } as J3DateRangeValue,
  invalid: { start: "2026-12-16", end: "2026-12-10" } as J3DateRangeValue,
  limited: { start: "", end: "" } as J3DateRangeValue,
  viaDatePicker: { start: "2026-12-28", end: "2027-01-03" } as J3DateRangeValue,
  singleDate: "2026-12-12",
  fieldRange: { start: "2026-12-10", end: "2026-12-14" } as J3DateRangeValue,
});

const events: string[] = [];
(window as unknown as { dateRangeEvents: string[] }).dateRangeEvents = events;

const target = document.body.appendChild(document.createElement("section"));
target.id = "date-range-pickers";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { id: "drp-states", style: "display: grid; justify-items: start; gap: 16px; padding: 16px" }, [
      h("div", { id: "drp-chosen" }, [
        h(J3DateRangePicker, {
          label: "Reporting period",
          name: "period",
          modelValue: state.chosen,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.chosen = v;
            events.push(`chosen:${v.start}..${v.end}`);
          },
          onValidity: (ok: boolean) => events.push(`chosen-valid:${ok}`),
        }),
      ]),
      h("div", { id: "drp-empty" }, [
        h(J3DateRangePicker, {
          label: "Empty period",
          modelValue: state.empty,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.empty = v;
            events.push(`empty:${v.start}..${v.end}`);
          },
        }),
      ]),
      h("div", { id: "drp-invalid" }, [
        h(J3DateRangePicker, {
          label: "Invalid period",
          modelValue: state.invalid,
          error: "End date must be on or after start date.",
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.invalid = v;
          },
        }),
      ]),
      h("div", { id: "drp-limited" }, [
        h(J3DateRangePicker, {
          label: "Limited sprint",
          modelValue: state.limited,
          min: "2026-12-01",
          max: "2027-01-31",
          maxSpan: 7,
          disabledDates: ["2026-12-15"],
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.limited = v;
            events.push(`limited:${v.start}..${v.end}`);
          },
        }),
      ]),
      h("div", { id: "drp-via-dp" }, [
        h(J3DatePicker<true>, {
          range: true,
          label: "Year-end window",
          modelValue: state.viaDatePicker,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.viaDatePicker = v;
            events.push(`via-dp:${v.start}..${v.end}`);
          },
        }),
      ]),
      h("div", { id: "drp-single-dp" }, [
        h(J3DatePicker, {
          label: "Single date",
          modelValue: state.singleDate,
          "onUpdate:modelValue": (v: string) => {
            state.singleDate = v;
            events.push(`single:${v}`);
          },
        }),
      ]),
      h("div", { id: "drp-field" }, [
        h(J3Field, { label: "Field period", hint: "Start and end in ISO format." }, () =>
          h(J3DateRangePicker, {
            modelValue: state.fieldRange,
            "onUpdate:modelValue": (v: J3DateRangeValue) => {
              state.fieldRange = v;
            },
          }),
        ),
      ]),
    ]),
  ]),
)
  .use(UI)
  .mount(target);
