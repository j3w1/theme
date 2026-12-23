import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, ref, type PropType, type VNodeChild } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Checkbox, J3ColorField, J3DatePicker, J3Field, J3Fieldset, J3InlineEdit, J3Provider, J3RadioGroup, J3Textarea, J3TextField, J3TimePicker, type J3FieldControl } from "../src/index";
import { useField } from "../src/primitives/field";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A control wired the way the default slot asks, recording the scope it was given. */
const wired = (seen?: J3FieldControl[]) => (scope: J3FieldControl) => {
  seen?.push({ ...scope });
  return h("input", {
    id: scope.id, "aria-describedby": scope.describedBy, "aria-invalid": scope.invalid ? "true" : undefined,
    required: scope.required, disabled: scope.disabled,
  });
};

it("names the control from the label and describes it with the help line", () => {
  const seen: J3FieldControl[] = [];
  const wrapper = mount(J3Field, { props: { label: "Branch", hint: "Protected default." }, slots: { default: wired(seen) }, attachTo: document.body });
  const input = wrapper.get("input");
  const label = wrapper.get("label");
  const id = input.attributes("id")!;
  expect(id).toBeTruthy();
  expect(label.attributes("for")).toBe(id);
  expect(label.attributes("id")).toBe(`${id}-label`);
  expect(label.text()).toBe("Branch");
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(document.getElementById(`${id}-message`)?.textContent).toBe("Protected default.");
  expect(wrapper.get(".j3-field-hint").element.tagName).toBe("SMALL");
  expect(input.attributes("aria-invalid")).toBeUndefined();
  expect(wrapper.find(".j3-field-error").exists()).toBe(false);
  expect(seen.at(-1)).toEqual({ id, labelId: `${id}-label`, describedBy: `${id}-message`, invalid: false, required: false, disabled: false });
  wrapper.unmount();
});

it("replaces the help with the error, marks the control invalid and keeps the × out of the description", async () => {
  const wrapper = mount(J3Field, { props: { label: "Branch", hint: "Protected default.", error: "No spaces allowed." }, slots: { default: wired() } });
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  const error = wrapper.get(".j3-field-error");
  expect(wrapper.find(".j3-field-hint").exists()).toBe(false);
  expect(error.attributes()).toMatchObject({ id: `${id}-message`, role: "alert" });
  expect(error.text()).toBe("× No spaces allowed.");
  expect(error.get('[aria-hidden="true"]').text()).toBe("×");
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("aria-invalid")).toBe("true");
  // Clearing the error brings the help back and the control is valid again.
  await wrapper.setProps({ error: "" });
  expect(wrapper.get(".j3-field-hint").text()).toBe("Protected default.");
  expect(input.attributes("aria-invalid")).toBeUndefined();
});

it("leaves aria-describedby off when there is no help or error", () => {
  const wrapper = mount(J3Field, { props: { label: "Branch" }, slots: { default: wired() } });
  expect(wrapper.get("input").attributes("aria-describedby")).toBeUndefined();
  expect(wrapper.findAll(".j3-field-hint, .j3-field-error")).toHaveLength(0);
});

it("marks required with a hidden * and tells the control", () => {
  const wrapper = mount(J3Field, { props: { label: "Task slug", required: true }, slots: { default: wired() } });
  const mark = wrapper.get("label .j3-field-required");
  expect(mark.text()).toBe("*");
  expect(mark.attributes("aria-hidden")).toBe("true");
  expect(wrapper.get("input").attributes("required")).toBeDefined();
  const plain = mount(J3Field, { props: { label: "Task slug" }, slots: { default: wired() } });
  expect(plain.find(".j3-field-required").exists()).toBe(false);
  expect(plain.get("input").attributes("required")).toBeUndefined();
});

it("shows count / max on the label row only with max, in danger above it", async () => {
  const wrapper = mount(J3Field, { props: { label: "Task slug", count: 16, max: 40 }, slots: { default: wired() } });
  const counter = wrapper.get(".j3-field-head > .j3-field-counter");
  expect(counter.text()).toBe("16 / 40");
  expect(counter.attributes("aria-live")).toBe("polite");
  expect(counter.classes()).not.toContain("j3-field-counter--over");
  await wrapper.setProps({ count: 41 });
  expect(counter.classes()).toContain("j3-field-counter--over");
  await wrapper.setProps({ count: undefined });
  expect(counter.text()).toBe("0 / 40");
  await wrapper.setProps({ max: undefined });
  expect(wrapper.find(".j3-field-counter").exists()).toBe(false);
});

it("passes disabled from the field and from every enclosing disabled fieldset to the control", async () => {
  const locked = ref(false);
  const outer = ref(false);
  const own = ref(false);
  const seen: J3FieldControl[] = [];
  const wrapper = mount(() => h(J3Fieldset, { legend: "Release", disabled: outer.value }, () =>
    h(J3Fieldset, { legend: "Target", disabled: locked.value }, () =>
      h(J3Field, { label: "Tag", disabled: own.value }, { default: wired(seen) }))));
  const input = () => wrapper.get("input");
  const fieldsets = () => wrapper.findAll("fieldset");
  expect(input().attributes("disabled")).toBeUndefined();
  expect(fieldsets().map(set => set.attributes("disabled"))).toEqual([undefined, undefined]);
  own.value = true;
  await nextTick();
  expect(input().attributes("disabled")).toBeDefined();
  own.value = false;
  locked.value = true;
  await nextTick();
  expect(fieldsets()[1].attributes("disabled")).toBeDefined();
  expect(input().attributes("disabled")).toBeDefined();
  locked.value = false;
  outer.value = true;
  await nextTick();
  expect(fieldsets()[0].attributes("disabled")).toBeDefined();
  expect(fieldsets()[1].attributes("disabled")).toBeUndefined();
  expect(seen.at(-1)?.disabled).toBe(true);
  outer.value = false;
  await nextTick();
  expect(seen.at(-1)?.disabled).toBe(false);
  expect(input().attributes("disabled")).toBeUndefined();
});

it("renders the legend and the default slot, and hands a nested field component the same wiring", () => {
  const Nested = defineComponent({
    props: { note: { type: String as PropType<string>, default: "" } },
    setup() {
      const field = useField();
      return () => h("output", { id: field?.value?.id, "aria-describedby": field?.value?.describedBy, "data-invalid": String(field?.value?.invalid), "data-labelled-by": field?.value?.labelId });
    },
  });
  const wrapper = mount(() => h(J3Fieldset, { legend: "Release target" }, () => [
    h(J3Field, { label: "Tag", error: "Use a v prefix." }, () => h(Nested)),
    h("p", { class: "extra" }, "Second child"),
  ]));
  const fieldset = wrapper.get("fieldset.j3-fieldset");
  expect(fieldset.element.firstElementChild?.tagName).toBe("LEGEND");
  expect(wrapper.get("legend.j3-fieldset-legend").text()).toBe("Release target");
  expect(wrapper.get("p.extra").text()).toBe("Second child");
  const output = wrapper.get("output");
  const id = wrapper.get("label").attributes("for");
  expect(output.attributes()).toMatchObject({ id, "aria-describedby": `${id}-message`, "data-invalid": "true", "data-labelled-by": `${id}-label` });
  // Outside a field there is no wiring.
  expect(mount(Nested).get("output").attributes("id")).toBeUndefined();
});

it("gives every field its own id and follows the provider's selection", () => {
  const wrapper = mount(() => h(J3Provider, { selectable: false }, () => [
    h(J3Field, { label: "One" }, { default: wired() }),
    h(J3Field, { label: "Two", selectable: "all" }, { default: wired() }),
    h(J3Fieldset, { legend: "Group" }),
  ]));
  const ids = wrapper.findAll("input").map(input => input.attributes("id"));
  expect(new Set(ids).size).toBe(2);
  expect(wrapper.findAll(".j3-field").map(field => field.attributes("data-j3-selectable"))).toEqual(["false", "all"]);
  expect(wrapper.get(".j3-fieldset").attributes("data-j3-selectable")).toBe("false");
  expect(mount(J3Field, { props: { label: "Alone" } }).attributes("data-j3-selectable")).toBe("true");
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h(J3Fieldset, { legend: "Release target" }, () => [
    h(J3Field, { label: "Tag", hint: "Pushed with the release.", required: true, count: 6, max: 40 }, { default: wired() }),
    h(J3Field, { label: "Branch", error: "No spaces allowed." }, { default: wired() }),
    h(J3Field, { label: "Notes", disabled: true }, { default: wired() }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const ids = Array.from(html.matchAll(/<input id="([^"]+)"/g), match => match[1]);
  expect(ids).toHaveLength(3);
  expect(new Set(ids).size).toBe(3);
  for (const id of ids) expect(html).toContain(`for="${id}"`);
  expect(html).toContain(`aria-describedby="${ids[0]}-message"`);
  expect(html).toContain(`id="${ids[1]}-message" class="j3-field-error" role="alert"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  const inputs = [...host.querySelectorAll("input")];
  expect(inputs.map(input => input.id)).toEqual(ids);
  for (const input of inputs) expect(host.querySelector(`label[for="${input.id}"]`)).not.toBeNull();
  expect(inputs.map(input => input.disabled)).toEqual([false, false, true]);
  app.unmount();
  host.remove();
});

// #224: one control owns the field at every moment; the others stand alone.
const owned = (children: () => VNodeChild) => {
  const wrapper = mount(() => h(J3Field, { label: "Summary", error: "Summary required." }, () => children()), { attachTo: document.body });
  /** The controls wired to the field, by name; exactly one id may match the label's for. */
  const owner = () => {
    const id = wrapper.get(".j3-field-head label").attributes("for")!;
    const controls = wrapper.findAll("input, textarea, [role=checkbox]");
    const named = controls.filter(control => control.attributes("id") === id);
    const described = controls.filter(control => control.attributes("aria-describedby")?.includes(`${id}-message`));
    const invalid = controls.filter(control => control.attributes("aria-invalid") === "true");
    expect(described.map(control => control.element)).toEqual(named.map(control => control.element));
    expect(invalid.map(control => control.element)).toEqual(named.map(control => control.element));
    expect(new Set(controls.map(control => control.attributes("id"))).size).toBe(controls.length);
    return named.map(control => control.attributes("name"));
  };
  return { wrapper, owner };
};
const line = (name: string, label?: string) => h(J3TextField, { key: name, name, label, modelValue: "" });
const area = (name: string, label?: string) => h(J3Textarea, { key: name, name, label, modelValue: "" });

it("gives a field with two controls to the first; the second keeps its own label until the first leaves (#224)", async () => {
  const first = ref(true);
  const { wrapper, owner } = owned(() => [first.value ? line("line", "Line") : null, area("area", "Details")]);
  expect(owner()).toEqual(["line"]);
  expect(wrapper.find(".j3-text-field-label").exists()).toBe(false);
  expect(wrapper.get(".j3-textarea-label").text()).toBe("Details");
  expect(wrapper.get(".j3-textarea-label").attributes("for")).toBe(wrapper.get("textarea").attributes("id"));
  first.value = false;
  await nextTick();
  expect(owner()).toEqual(["area"]);
  expect(wrapper.find(".j3-textarea-label").exists()).toBe(false);
  // The control that comes back stands beside the owner.
  first.value = true;
  await nextTick();
  expect(owner()).toEqual(["area"]);
  expect(wrapper.get(".j3-text-field-label").text()).toBe("Line");
  wrapper.unmount();
});

it("hands the field over in the same render, in either source order and on a new key, without a missing-name warning (#224)", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  for (const areaFirst of [true, false]) {
    const multi = ref(false);
    const { wrapper, owner } = owned(() => {
      const pair = [multi.value ? area("area") : null, multi.value ? null : line("line")];
      return areaFirst ? pair : pair.reverse();
    });
    expect(owner()).toEqual(["line"]);
    for (const next of [true, false, true]) {
      multi.value = next;
      await nextTick();
      expect(owner(), `area first: ${areaFirst}`).toEqual([next ? "area" : "line"]);
    }
    wrapper.unmount();
  }
  const generation = ref(0);
  const { wrapper, owner } = owned(() => line(`line-${generation.value}`));
  for (generation.value = 1; generation.value < 3; generation.value++) {
    await nextTick();
    expect(owner()).toEqual([`line-${generation.value}`]);
  }
  wrapper.unmount();
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => text.includes("accessible name"))).toEqual([]);
});

it("passes the field on when KeepAlive puts its owner away, and back when it returns (#224)", async () => {
  const multi = ref(false);
  const { wrapper, owner } = owned(() => h(KeepAlive, null, { default: () => (multi.value ? area("area") : line("line")) }));
  expect(owner()).toEqual(["line"]);
  for (const next of [true, false, true, false]) {
    multi.value = next;
    await nextTick();
    expect(owner()).toEqual([next ? "area" : "line"]);
  }
  wrapper.unmount();
});

it("keeps the same owner of two when KeepAlive puts the whole page away and back (#224)", async () => {
  const away = ref(false);
  const Page = defineComponent(() => () => h(J3Field, { label: "Summary", error: "Summary required." }, () => [line("line", "Line"), area("area", "Details")]));
  const wrapper = mount(() => h(KeepAlive, null, { default: () => (away.value ? h("p", "Away") : h(Page)) }));
  const owner = () => wrapper.get(`#${CSS.escape(wrapper.get(".j3-field-head label").attributes("for")!)}`).attributes("name");
  expect(owner()).toBe("line");
  for (away.value of [true, false, true, false]) await nextTick();
  expect(owner()).toBe("line");
  expect(wrapper.find(".j3-text-field-label").exists()).toBe(false);
  expect(wrapper.get(".j3-textarea-label").text()).toBe("Details");
});

it("keeps a radio group's focused radio when the field passes to it, and sends the label's click to the owner (#224)", async () => {
  const custom = ref(true);
  const other = ref(false);
  const group = (key: string, legend: string) => h(J3RadioGroup, { key, legend, items: [key, "Other"], modelValue: key });
  const wrapper = mount(() => h(J3Field, { label: "Mode" }, () => [
    other.value ? group("first", "First") : null, custom.value ? line("line", "Line") : null, group("mode", "Own title"),
  ]), { attachTo: document.body });
  const radio = wrapper.get<HTMLElement>("[role=radio]").element;
  expect(wrapper.get(".j3-radio-group-legend").element.tagName).toBe("DIV");
  expect(wrapper.get("[role=radiogroup]").attributes("aria-labelledby")).toBe(wrapper.get(".j3-radio-group-legend").attributes("id"));
  radio.focus();
  custom.value = false;
  await nextTick();
  expect(document.activeElement).toBe(radio);
  expect(wrapper.find(".j3-radio-group-legend").exists()).toBe(false);
  // A group that comes later stands before the owner in the page.
  other.value = true;
  await nextTick();
  radio.blur();
  await wrapper.get(".j3-field-head label").trigger("click");
  expect(document.activeElement).toBe(radio);
  wrapper.unmount();
});

it.each([["J3DatePicker", J3DatePicker], ["J3ColorField", J3ColorField], ["J3TimePicker", J3TimePicker]])("wires %s's own control to the field, or none while another control owns it (#224)", async (_, Composite) => {
  const beside = ref(true);
  const wrapper = mount(() => h(J3Field, { label: "Value", hint: "One value." }, () => [
    beside.value ? line("line") : null, h("div", { class: "composite" }, h(Composite as typeof J3ColorField, { label: "Own" })),
  ]));
  const id = wrapper.get(".j3-field-head label").attributes("for")!;
  const wired = () => wrapper.get(".composite").findAll("[id]").filter(el => el.attributes("id") === id);
  expect(wired()).toHaveLength(0);
  beside.value = false;
  await nextTick();
  expect(wired()).toHaveLength(1);
  expect(wired()[0].attributes("aria-describedby")).toContain(`${id}-message`);
});

it("shares the field between a composite and the control it draws, and leaves none to a control beside it (#224)", async () => {
  const { wrapper, owner } = owned(() => [
    h(J3InlineEdit, { modelValue: "Draft", editing: true, name: "inline" }),
    h(J3Checkbox, { label: "Pin", name: "pin" }),
  ]);
  await nextTick();
  expect(wrapper.get("input").attributes("id")).toBe(wrapper.get(".j3-field-head label").attributes("for"));
  expect(owner()).toHaveLength(1);
  expect(wrapper.get("[role=checkbox]").attributes("aria-invalid")).toBeUndefined();
  wrapper.unmount();
});

it("disables every control in a disabled field, also the one that does not own it (#224)", async () => {
  const disabled = ref(true);
  const wrapper = mount(() => h(J3Field, { label: "Summary", disabled: disabled.value }, () => [line("line"), area("area", "Details")]));
  const states = () => wrapper.findAll<HTMLInputElement>("input, textarea").map(control => control.element.disabled);
  expect(states()).toEqual([true, true]);
  disabled.value = false;
  await nextTick();
  expect(states()).toEqual([false, false]);
});

it("renders and hydrates a field with two controls to the same owner (#224)", async () => {
  const tree = () => h(J3Field, { label: "Summary", hint: "One line." }, () => [line("line", "Line"), area("area", "Details")]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  vi.unstubAllGlobals();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const ids = () => [...host.querySelectorAll("input, textarea")].map(control => control.id);
  const before = ids();
  expect(before[0]).toBe(host.querySelector(".j3-field-head label")!.getAttribute("for"));
  expect(before[1]).not.toBe(before[0]);
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(ids()).toEqual(before);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  app.unmount();
  host.remove();
});

it("writes every J3Field and J3Fieldset text size and line height in rem (D-061, A16)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  (\.j3-field[\w-]*[^{]*|[^{\n]*\.j3-fieldset[\w-]*[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // The 13 px panel text sits on v1.38's 1.384615rem line: 1.384615rem * 0.8125 = 1.1249996875rem (D-061).
  expect(css.match(/\n  \.j3-field \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("1.1249996875");
  expect(css.match(/\n  \.j3-fieldset \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("1.1249996875");
  expect(css.match(/\n  \.j3-field \.j3-field-counter \{[^}]*line-height:\s*([\d.]+)rem/)?.[1]).toBe("0.9999998125");
  expect(css.match(/\n  \.j3-field > \.j3-field-hint \{[^}]*line-height:\s*([\d.]+)rem/)?.[1]).toBe("0.9999998125");
  expect(css.match(/\n  \.j3-fieldset > \.j3-fieldset-legend \{[^}]*font-size:\s*([\d.]+)rem/)?.[1]).toBe("0.7500000625");
});
