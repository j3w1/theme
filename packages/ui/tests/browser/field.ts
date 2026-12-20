import { createApp, h } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, type J3FieldControl, type J3FieldProps } from "../../src/index";

// The J3Field and J3Fieldset states from the C1 inventory (rows 26 and 27), with the v1.38 state markup: a 24 px control
// in each field, a 24 px row in each fieldset. The control is a bare input sized like a C1 field; it carries no colour,
// because the field's own parts are what these tests measure.
const control = (value: string) => (scope: J3FieldControl) => h("input", {
  id: scope.id, value, "aria-describedby": scope.describedBy, "aria-invalid": scope.invalid ? "true" : undefined,
  required: scope.required, disabled: scope.disabled, style: "box-sizing: border-box; display: block; width: 100%; height: 24px; margin: 0",
});
const field = (id: string, props: J3FieldProps, value = "main") => h(J3Field, { id, ...props }, { default: control(value) });
const row = (text: string) => h("span", { class: "row", style: "display: block; height: 24px" }, text);

const target = document.body.appendChild(document.createElement("section"));
target.id = "fields";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  // Wider than a field, so the 240 px cap shows.
  h("div", { id: "states", style: "width: 400px; display: grid; gap: 24px; padding: 8px" }, [
    field("field-help", { label: "Branch", hint: "Protected default." }),
    field("field-invalid", { label: "Branch", hint: "Protected default.", error: "No spaces allowed." }, "my branch"),
    field("field-disabled", { label: "Branch", hint: "Locked by policy.", disabled: true }),
    field("field-usage", { label: "Task slug", required: true, hint: "Used in worktree paths and branch names.", count: 16, max: 40 }, "theme-renovation"),
    field("field-over", { label: "Package scope", count: 41, max: 40 }, "x".repeat(41)),
  ]),
  h("div", { id: "fieldsets", style: "width: 320px; display: grid; gap: 24px; padding: 8px" }, [
    h(J3Fieldset, { id: "fieldset-enabled", legend: "Active" }, () => row("Deploy docs")),
    h(J3Fieldset, { id: "fieldset-disabled", legend: "Locked", disabled: true }, () => row("Deploy docs")),
  ]),
  // The keyboard journey: a fieldset of fields with one disabled, then a disabled fieldset.
  h("div", { id: "journey", style: "width: 320px; display: grid; gap: 12px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3Fieldset, { id: "release", legend: "Release target" }, () => [
      field("journey-tag", { label: "Tag", required: true, hint: "Pushed with the release." }, "v5.0.0"),
      field("journey-branch", { label: "Branch", hint: "Locked by policy.", disabled: true }),
      field("journey-notes", { label: "Notes", error: "Write one line." }, ""),
    ]),
    h(J3Fieldset, { id: "archived", legend: "Archived release", disabled: true }, () => [
      field("archived-tag", { label: "Tag" }, "v4.0.0"),
      field("archived-notes", { label: "Notes" }, "Final 4.x"),
    ]),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
])).use(UI).mount(target);
