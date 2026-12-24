import { createApp, h, reactive } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3TextField, J3TimePicker } from "../../src/index";

const state = reactive({
  usage: "14:15",
  ampm: "14:15",
  invalid: "14:15",
  disabled: "14:15",
  readonly: "14:15",
  duration: "1 h",
  rangeStart: "22:00",
  rangeEnd: "07:00",
  rangeDays: [1, 2, 3, 4, 5],
  fieldVal: "09:30",
  fieldsetVal: "10:00",
});

const events: string[] = [];
(window as unknown as { timePickerEvents: string[] }).timePickerEvents = events;

const target = document.body.appendChild(document.createElement("section"));
target.id = "time-pickers";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 16px" }, [
      h(J3TimePicker, {
        id: "tp-rest",
        label: "Start time",
        modelValue: state.usage,
        "onUpdate:modelValue": (v: string) => {
          state.usage = v;
          events.push(`rest:${v}`);
        },
      }),
      h(J3TimePicker, {
        id: "tp-12h",
        label: "12-hour",
        use24h: false,
        modelValue: state.ampm,
        "onUpdate:modelValue": (v: string) => {
          state.ampm = v;
          events.push(`12h:${v}`);
        },
      }),
      h(J3TimePicker, {
        id: "tp-invalid",
        label: "Start",
        modelValue: state.invalid,
        error: "Choose a time after 09:30.",
        "onUpdate:modelValue": (v: string) => {
          state.invalid = v;
        },
      }),
      h(J3TimePicker, {
        id: "tp-disabled",
        label: "Start",
        modelValue: state.disabled,
        disabled: true,
      }),
      h(J3TimePicker, {
        id: "tp-readonly",
        label: "Fixed",
        modelValue: state.readonly,
        readonly: true,
      }),
      h(J3TimePicker, {
        id: "tp-duration",
        mode: "duration",
        label: "Break reminder",
        modelValue: state.duration,
        "onUpdate:modelValue": (v: string) => {
          state.duration = v;
          events.push(`duration:${v}`);
        },
      }),
      h(J3TimePicker, {
        id: "tp-range",
        mode: "range",
        label: "Quiet hours",
        start: state.rangeStart,
        end: state.rangeEnd,
        days: state.rangeDays,
        "onUpdate:start": (v: string) => {
          state.rangeStart = v;
          events.push(`range-start:${v}`);
        },
        "onUpdate:end": (v: string) => {
          state.rangeEnd = v;
          events.push(`range-end:${v}`);
        },
        "onUpdate:days": (v: number[]) => {
          state.rangeDays = v;
          events.push(`range-days:${v.join(",")}`);
        },
      }),
      h(J3TimePicker, {
        id: "tp-range-disabled",
        mode: "range",
        label: "Locked hours",
        start: "22:00",
        end: "07:00",
        days: [5],
        disabled: true,
      }),
    ]),
    h("div", { id: "wired", style: "display: grid; gap: 16px; width: 320px; padding: 16px" }, [
      h(J3Field, { id: "field-wrap", label: "Deploy window", hint: "24-hour UTC.", required: true }, () =>
        h(J3TimePicker, {
          label: "Deploy window",
          modelValue: state.fieldVal,
          "onUpdate:modelValue": (v: string) => {
            state.fieldVal = v;
          },
        }),
      ),
      h(J3Fieldset, { id: "fieldset-wrap", legend: "Archived", disabled: true }, () =>
        h(J3TimePicker, { label: "Locked time", modelValue: state.fieldsetVal }),
      ),
    ]),
    h("div", { id: "focus-bench", style: "display: flex; align-items: center; gap: 16px; padding: 16px" }, [
      h("button", { id: "before-tp", type: "button" }, "Before"),
      h(J3TimePicker, { id: "tp-focus", label: "Focus target", modelValue: "09:00" }),
      h("button", { id: "after-tp", type: "button" }, "After"),
    ]),
  ]),
)
  .use(UI)
  .mount(target);

// The error look in each mode beside a J3TextField's.
const invalid = document.body.appendChild(document.createElement("section"));
invalid.id = "time-invalid";
const error = "Choose another time.";
createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; justify-items: start; gap: 16px; padding: 16px" }, [
      h(J3TextField, { id: "ti-text", label: "Name", modelValue: "Release", error }),
      h(J3TimePicker, { id: "ti-time", label: "Time", modelValue: "09:00", error }),
      h(J3TimePicker, { id: "ti-duration", mode: "duration", label: "Length", modelValue: "1 h", error }),
      h(J3TimePicker, { id: "ti-range", mode: "range", label: "Hours", start: "22:00", end: "07:00", error }),
      h(J3TimePicker, { id: "ti-disabled", label: "Locked", modelValue: "09:00", disabled: true, error }),
    ]),
  ),
)
  .use(UI)
  .mount(invalid);
