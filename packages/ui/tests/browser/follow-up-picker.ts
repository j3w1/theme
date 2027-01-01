import { createApp, h, reactive } from "vue";
import UI, { J3Field, J3FollowUpPicker, J3Provider, type J3FollowUpValue } from "../../src/index";

const state = reactive<{
  empty: J3FollowUpValue | null;
  chosen: J3FollowUpValue | null;
  overdue: J3FollowUpValue | null;
  dateOnly: J3FollowUpValue | null;
  lateEvening: J3FollowUpValue | null;
  friday: J3FollowUpValue | null;
  yearEnd: J3FollowUpValue | null;
  chinaZone: J3FollowUpValue | null;
  constrained: J3FollowUpValue | null;
  futureMin: J3FollowUpValue | null;
  buttonVar: J3FollowUpValue | null;
  formValue: J3FollowUpValue | null;
}>({
  empty: null,
  chosen: { date: "2026-01-02", time: "09:00" },
  overdue: { date: "2025-12-31", time: "16:00" },
  dateOnly: { date: "2026-01-05" },
  lateEvening: null,
  friday: null,
  yearEnd: null,
  chinaZone: null,
  constrained: null,
  futureMin: null,
  buttonVar: null,
  formValue: { date: "2026-01-02", time: "09:00" },
});

const formSubmits: Record<string, string>[] = [];
(window as unknown as { followUpFormSubmits: Record<string, string>[] }).followUpFormSubmits = formSubmits;

const target = document.body.appendChild(document.createElement("section"));
target.id = "follow-up-pickers";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "fup-grid", style: "display: grid; justify-items: start; gap: 16px; padding: 16px; max-width: 100%" }, [
      h("div", { id: "fup-empty" }, [
        h(J3FollowUpPicker, {
          label: "Follow-up",
          now: "2026-01-01T10:30",
          modelValue: state.empty,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.empty = v;
          },
        }),
      ]),
      h("div", { id: "fup-chosen" }, [
        h(J3FollowUpPicker, {
          label: "Supplier check",
          now: "2026-01-01T10:30",
          modelValue: state.chosen,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.chosen = v;
          },
        }),
      ]),
      h("div", { id: "fup-overdue" }, [
        h(J3FollowUpPicker, {
          label: "Packing list",
          now: "2026-01-01T10:30",
          modelValue: state.overdue,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.overdue = v;
          },
        }),
      ]),
      h("div", { id: "fup-date-only" }, [
        h(J3FollowUpPicker, {
          label: "Review day",
          dateOnly: true,
          now: "2026-01-01T10:30",
          modelValue: state.dateOnly,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.dateOnly = v;
          },
        }),
      ]),
      h("div", { id: "fup-late" }, [
        h(J3FollowUpPicker, {
          label: "Late evening",
          now: "2026-01-01T21:30",
          pastChoices: "disable",
          modelValue: state.lateEvening,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.lateEvening = v;
          },
        }),
      ]),
      h("div", { id: "fup-friday" }, [
        h(J3FollowUpPicker, {
          label: "Friday check",
          now: "2026-01-02T11:00",
          modelValue: state.friday,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.friday = v;
          },
        }),
      ]),
      h("div", { id: "fup-year-end" }, [
        h(J3FollowUpPicker, {
          label: "Year boundary",
          now: "2026-12-31T10:00",
          modelValue: state.yearEnd,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.yearEnd = v;
          },
        }),
      ]),
      h("div", { id: "fup-china" }, [
        h(J3FollowUpPicker, {
          label: "China time",
          now: "2025-12-31T20:30:00Z",
          timeZone: "Asia/Shanghai",
          modelValue: state.chinaZone,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.chinaZone = v;
          },
        }),
      ]),
      h("div", { id: "fup-constrained" }, [
        h(J3FollowUpPicker, {
          label: "Constrained",
          now: "2026-01-01T10:30",
          min: "2026-01-02T10:00",
          max: "2026-01-10",
          disabledDays: [0, 6],
          modelValue: state.constrained,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.constrained = v;
          },
        }),
      ]),
      h("div", { id: "fup-future-min" }, [
        h(J3FollowUpPicker, {
          label: "Future window",
          now: "2026-01-31T10:30",
          min: "2026-02-05",
          max: "2026-02-20",
          choices: [{ id: "past-only", label: "Too early", date: "2026-02-01", time: "09:00" }],
          modelValue: state.futureMin,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.futureMin = v;
          },
        }),
      ]),
      h("div", { id: "fup-button" }, [
        h(J3FollowUpPicker, {
          variant: "button",
          placeholder: "Remind me",
          now: "2026-01-01T10:30",
          modelValue: state.buttonVar,
          "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
            state.buttonVar = v;
          },
        }),
      ]),
      h(
        "form",
        {
          id: "fup-form",
          onSubmit: (event: Event) => {
            event.preventDefault();
            const fd = new FormData(event.currentTarget as HTMLFormElement);
            const record: Record<string, string> = {};
            for (const [k, v] of fd.entries()) record[k] = String(v);
            formSubmits.push(record);
          },
        },
        [
          h(J3Field, { label: "Form follow-up" }, () =>
            h(J3FollowUpPicker, {
              name: "followUp",
              dateName: "followUpDate",
              timeName: "followUpTime",
              now: "2026-01-01T10:30",
              modelValue: state.formValue,
              "onUpdate:modelValue": (v: J3FollowUpValue | null) => {
                state.formValue = v;
              },
            }),
          ),
          h("button", { id: "fup-submit", type: "submit" }, "Submit"),
        ],
      ),
    ]),
  ),
)
  .use(UI)
  .mount(target);
