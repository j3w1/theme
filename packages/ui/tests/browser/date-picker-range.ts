import { createApp, h, reactive } from "vue";
import UI, {
  J3DatePicker,
  J3Field,
  J3Provider,
  type J3DateRangePreset,
  type J3DateRangeValue,
} from "../../src/index";

const PRESETS: readonly J3DateRangePreset[] = [
  { label: "Today", value: (todayIso) => ({ start: todayIso, end: todayIso }) },
  { label: "Last 7 days", value: () => ({ start: "2026-12-06", end: "2026-12-12" }) },
];

const state = reactive({
  chosen: { start: "2026-12-10", end: "2026-12-16" } as J3DateRangeValue,
  empty: { start: "", end: "" } as J3DateRangeValue,
  invalid: { start: "2026-12-16", end: "2026-12-10" } as J3DateRangeValue,
  limited: { start: "", end: "" } as J3DateRangeValue,
  withPresets: { start: "2026-12-28", end: "2027-01-03" } as J3DateRangeValue,
  longCrossYear: { start: "2026-12-28", end: "2027-12-31" } as J3DateRangeValue,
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
        h(J3DatePicker<true>, {
          range: true,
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
        h(J3DatePicker<true>, {
          range: true,
          label: "Empty period",
          modelValue: state.empty,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.empty = v;
            events.push(`empty:${v.start}..${v.end}`);
          },
        }),
      ]),
      h("div", { id: "drp-invalid" }, [
        h(J3DatePicker<true>, {
          range: true,
          label: "Invalid period",
          modelValue: state.invalid,
          error: "End date must be on or after start date.",
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.invalid = v;
          },
        }),
      ]),
      h("div", { id: "drp-limited" }, [
        h(J3DatePicker<true>, {
          range: true,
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
      h("div", { id: "drp-presets" }, [
        h(J3DatePicker<true>, {
          range: true,
          label: "Year-end window",
          presets: PRESETS,
          modelValue: state.withPresets,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.withPresets = v;
            events.push(`presets:${v.start}..${v.end}`);
          },
        }),
      ]),
      h("div", { id: "drp-long" }, [
        h(J3DatePicker<true>, {
          range: true,
          label: "Cross-year span",
          modelValue: state.longCrossYear,
          "onUpdate:modelValue": (v: J3DateRangeValue) => {
            state.longCrossYear = v;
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
          h(J3DatePicker<true>, {
            range: true,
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
