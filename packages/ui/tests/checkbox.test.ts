import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Checkbox, J3Field, J3Fieldset, J3Provider } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("renders a checkbox button with the box, the label and aria-checked false, true or mixed", async () => {
  const wrapper = mount(J3Checkbox, { props: { label: "Wrap long lines" } });
  const button = wrapper.get("button.j3-checkbox-control");
  expect(wrapper.classes()).toContain("j3-checkbox");
  expect(button.attributes()).toMatchObject({ type: "button", role: "checkbox", "aria-checked": "false" });
  expect(button.attributes("aria-invalid")).toBeUndefined();
  expect(button.attributes("disabled")).toBeUndefined();
  expect(wrapper.get(".j3-checkbox-label").text()).toBe("Wrap long lines");
  expect(wrapper.find(".j3-checkbox-box svg").exists()).toBe(false);
  await wrapper.setProps({ modelValue: true });
  expect(button.attributes("aria-checked")).toBe("true");
  expect(wrapper.get(".j3-checkbox-box svg path").attributes("d")).toBe("M3 8.4L6.3 11.7L13 4.3");
  await wrapper.setProps({ indeterminate: true });
  expect(button.attributes("aria-checked")).toBe("mixed");
  expect(wrapper.get(".j3-checkbox-box svg path").attributes("d")).toBe("M3 8H13");
  expect(wrapper.get(".j3-checkbox-box svg").attributes("aria-hidden")).toBe("true");
  // The default slot replaces the label text.
  const slotted = mount(J3Checkbox, { slots: { default: () => h("code", "tokens.css") } });
  expect(slotted.get(".j3-checkbox-label code").text()).toBe("tokens.css");
  // No label, no slot: no empty label part.
  expect(mount(J3Checkbox).find(".j3-checkbox-label").exists()).toBe(false);
});

it("emits update:modelValue with the opposite value on a press, and works with v-model", async () => {
  const checked = ref(false);
  const wrapper = mount(() => h(J3Checkbox, { label: "Wrap", modelValue: checked.value, "onUpdate:modelValue": (value: boolean) => (checked.value = value) }));
  await wrapper.get("button").trigger("click");
  expect(checked.value).toBe(true);
  expect(wrapper.get("button").attributes("aria-checked")).toBe("true");
  await wrapper.get("button").trigger("click");
  expect(checked.value).toBe(false);
  const mixed = mount(J3Checkbox, { props: { indeterminate: true, modelValue: false } });
  await mixed.get("button").trigger("click");
  expect(mixed.emitted("update:modelValue")).toEqual([[true]]);
});

it("ignores presses when disabled or readonly, and marks them", async () => {
  const disabled = mount(J3Checkbox, { props: { label: "Locked", disabled: true } });
  expect(disabled.get("button").attributes("disabled")).toBeDefined();
  await disabled.get("button").trigger("click");
  expect(disabled.emitted("update:modelValue")).toBeUndefined();
  const readonly = mount(J3Checkbox, { props: { label: "Signed", readonly: true, modelValue: true } });
  expect(readonly.get("button").attributes("aria-readonly")).toBe("true");
  expect(readonly.get("button").attributes("disabled")).toBeUndefined();
  await readonly.get("button").trigger("click");
  expect(readonly.emitted("update:modelValue")).toBeUndefined();
  expect(mount(J3Checkbox, { props: { required: true } }).get("button").attributes("aria-required")).toBe("true");
});

it("shows the error under the row, marks the box invalid and keeps the × out of the description", async () => {
  const wrapper = mount(J3Checkbox, { props: { label: "Accept release checklist", error: "Confirm the checklist before publishing." }, attachTo: document.body });
  const button = wrapper.get("button");
  const error = wrapper.get(".j3-checkbox-error");
  expect(button.attributes("aria-invalid")).toBe("true");
  expect(error.attributes("role")).toBe("alert");
  expect(button.attributes("aria-describedby")).toBe(error.attributes("id"));
  expect(error.text()).toBe("× Confirm the checklist before publishing.");
  expect(error.get('[aria-hidden="true"]').text()).toBe("×");
  await wrapper.setProps({ error: "" });
  expect(wrapper.find(".j3-checkbox-error").exists()).toBe(false);
  expect(button.attributes("aria-invalid")).toBeUndefined();
  expect(button.attributes("aria-describedby")).toBeUndefined();
  wrapper.unmount();
});

it("takes the J3Field's id, description, invalid, required and disabled state, and both labels when it has its own", async () => {
  const locked = ref(false);
  const wrapper = mount(() => h(J3Fieldset, { legend: "Release", disabled: locked.value }, () => [
    h(J3Field, { label: "Terms", hint: "Required before publishing.", required: true }, () => h(J3Checkbox, { label: "I accept" })),
    h(J3Field, { label: "Notify the team", error: "Pick one." }, () => h(J3Checkbox)),
  ]));
  const [own, bare] = wrapper.findAll("button");
  const [ownLabel, bareLabel] = wrapper.findAll("label");
  const ownId = own.attributes("id")!;
  expect(ownId).toBeTruthy();
  expect(ownLabel.attributes("for")).toBe(ownId);
  expect(own.attributes()).toMatchObject({ "aria-describedby": `${ownId}-message`, "aria-required": "true" });
  expect(own.attributes("aria-labelledby")).toBe(`${ownId}-label ${wrapper.findAll(".j3-checkbox-label")[0].attributes("id")}`);
  expect(own.attributes("aria-invalid")).toBeUndefined();
  const bareId = bare.attributes("id")!;
  expect(bareLabel.attributes("for")).toBe(bareId);
  expect(bare.attributes()).toMatchObject({ "aria-describedby": `${bareId}-message`, "aria-invalid": "true" });
  expect(bare.attributes("aria-labelledby")).toBeUndefined();
  expect(bare.attributes("aria-required")).toBeUndefined();
  locked.value = true;
  await nextTick();
  expect(wrapper.findAll("button").map(button => button.attributes("disabled"))).toEqual(["", ""]);
  // Its own error describes it instead of the field's line.
  const errored = mount(() => h(J3Field, { label: "Terms", hint: "Help." }, () => h(J3Checkbox, { label: "I accept", error: "Accept them." })));
  const box = errored.get("button");
  expect(box.attributes("aria-describedby")).toBe(errored.get(".j3-checkbox-error").attributes("id"));
});

it("is chrome for selection unless the provider or the prop says otherwise", () => {
  expect(mount(J3Checkbox).attributes("data-j3-selectable")).toBe("false");
  const wrapper = mount(() => h(J3Provider, { selectable: true }, () => [h(J3Checkbox), h(J3Checkbox, { selectable: "all" })]));
  expect(wrapper.findAll(".j3-checkbox").map(box => box.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h(J3Fieldset, { legend: "Release target" }, () => [
    h(J3Field, { label: "Terms", hint: "Required before publishing.", required: true }, () => h(J3Checkbox, { label: "I accept" })),
    h(J3Checkbox, { label: "Accept release checklist", error: "Confirm the checklist before publishing." }),
    h(J3Checkbox, { label: "All exports", indeterminate: true }),
    h(J3Checkbox, { label: "Locked", disabled: true, modelValue: true }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  expect(html).toContain('aria-checked="mixed"');
  expect(html).toContain('aria-checked="false"');
  const fieldId = html.match(/<button id="([^"]+)"/)?.[1];
  expect(fieldId).toBeTruthy();
  expect(html).toContain(`for="${fieldId}"`);
  const errorId = html.match(/id="([^"]+)" class="j3-checkbox-error"/)?.[1];
  expect(html).toContain(`aria-describedby="${errorId}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  const buttons = [...host.querySelectorAll("button")];
  expect(buttons[0].id).toBe(fieldId);
  expect(buttons[1].getAttribute("aria-describedby")).toBe(errorId);
  expect(buttons.map(button => button.disabled)).toEqual([false, false, false, true]);
  app.unmount();
  host.remove();
});

it("writes every J3Checkbox text size and line height in rem (D-056, A16)", () => {
  const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/index.css"), "utf8");
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-checkbox(?![\w-])[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(3);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // v1.38's 11.5 px row text on an 18 px line (1.384615rem * 0.8125), and the 12 px label (0.923077rem * 0.8125) on an 18 px line (D-061).
  expect(css.match(/\n  \.j3-checkbox \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("1.1249996875");
  expect(css.match(/\n  \.j3-checkbox > \.j3-checkbox-control \{[^}]*font-size: ([\d.]+)rem;[^}]*line-height: ([\d.]+)rem;/)?.slice(1)).toEqual(["0.7500000625", "1.1249996875"]);
});

it("keeps its own state when unbound and follows the parent when bound, as defineModel does (A3)", async () => {
  const alone = mount(J3Checkbox, { props: { label: "Wrap" } });
  await alone.get("button").trigger("click");
  expect(alone.get("button").attributes("aria-checked")).toBe("true");
  expect(alone.find(".j3-checkbox-box svg").exists()).toBe(true);
  await alone.get("button").trigger("click");
  expect(alone.get("button").attributes("aria-checked")).toBe("false");
  expect(alone.emitted("update:modelValue")).toEqual([[true], [false]]);
  // Bound: the parent decides. One that refuses the change keeps the box as it was; its own change shows.
  const held = ref(false);
  const updates: boolean[] = [];
  const bound = mount(() => h(J3Checkbox, { label: "Held", modelValue: held.value, "onUpdate:modelValue": (value: boolean) => updates.push(value) }));
  await bound.get("button").trigger("click");
  expect(updates).toEqual([true]);
  expect(bound.get("button").attributes("aria-checked")).toBe("false");
  held.value = true;
  await nextTick();
  expect(bound.get("button").attributes("aria-checked")).toBe("true");
});

it("keeps class and style on the root and gives every other attribute to the checkbox, so an aria-label names it (A4)", () => {
  const wrapper = mount(J3Checkbox, { attrs: { class: "row-box", style: "margin: 2px", "aria-label": "Select row 1", "data-row": "1", id: "row-1" } });
  expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-checkbox", "row-box"]));
  expect(wrapper.attributes("style")).toBe("margin: 2px;");
  expect(wrapper.attributes("aria-label")).toBeUndefined();
  expect(wrapper.attributes("data-row")).toBeUndefined();
  const button = wrapper.get("button");
  expect(button.attributes()).toMatchObject({ "aria-label": "Select row 1", "data-row": "1", id: "row-1", role: "checkbox" });
  expect(button.classes()).toEqual(["j3-checkbox-control"]);
  const labelled = mount(J3Checkbox, { attrs: { "aria-labelledby": "name", "aria-describedby": "more" }, props: { error: "Pick one." } });
  expect(labelled.get("button").attributes("aria-labelledby")).toBe("name");
  expect(labelled.get("button").attributes("aria-describedby")).toBe(`${labelled.get(".j3-checkbox-error").attributes("id")} more`);
});

it("keeps a consumer's aria-invalid and aria-required on the checkbox (#219 review a4 A-3)", () => {
  const wrapper = mount(J3Checkbox, { props: { label: "Agree" }, attrs: { "aria-invalid": "true", "aria-required": "true" } });
  expect(wrapper.get("button").attributes()).toMatchObject({ "aria-invalid": "true", "aria-required": "true" });
  // The field's invalid and required states win over a consumer's false values.
  const conflict = mount(() => h(J3Field, { label: "Terms", error: "Accept the terms.", required: true }, () => [
    h(J3Checkbox, { label: "I accept", "aria-invalid": "false", "aria-required": "false" }),
  ]));
  expect(conflict.get("button").attributes()).toMatchObject({ "aria-invalid": "true", "aria-required": "true" });
});
