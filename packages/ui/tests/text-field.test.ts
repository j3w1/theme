import { mount } from "@vue/test-utils";
import { readUiStyles } from "./helpers/styles";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Textarea, J3TextField } from "../src/index";
import FieldSiblings from "./fixtures/FieldSiblings.vue";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it("J3TextField: v-model reads the value, emits every edit and keeps its own value without a binding", async () => {
  const value = ref("theme");
  const Host = defineComponent(() => () => h(J3TextField, { label: "Repository", modelValue: value.value, "onUpdate:modelValue": (next: string) => { value.value = next; } }));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  expect(input.element.value).toBe("theme");
  await input.setValue("theme-ui");
  expect(value.value).toBe("theme-ui");
  value.value = "ports";
  await nextTick();
  expect(input.element.value).toBe("ports");
  wrapper.unmount();

  const alone = mount(J3TextField, { props: { label: "Repository" } });
  expect(alone.get("input").element.value).toBe("");
  await alone.get("input").setValue("draft");
  expect(alone.emitted("update:modelValue")).toEqual([["draft"]]);
  expect(alone.get("input").element.value).toBe("draft");
});

it("J3TextField: a bound value the parent does not change stays shown, with its clear ×", async () => {
  const wrapper = mount(J3TextField, { props: { label: "Tag", modelValue: "v5.0.0", "onUpdate:modelValue": () => undefined, clearable: true } });
  await wrapper.get(".j3-text-field-clear").trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([[""]]);
  expect(wrapper.get("input").element.value).toBe("v5.0.0");
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(true);
});

it("J3TextField: v-model.trim strips the outer spaces of each edit", async () => {
  const value = ref("");
  const Host = defineComponent(() => () => h(J3TextField, {
    label: "Repository", modelValue: value.value, modelModifiers: { trim: true }, "onUpdate:modelValue": (next: string) => { value.value = next; },
  }));
  const wrapper = mount(Host);
  const input = wrapper.get("input");
  input.element.value = "  theme  ";
  await input.trigger("input");
  expect(value.value).toBe("theme");
});

it("J3TextField alone: its label names the input, its error describes it, and other attributes reach the input", () => {
  const wrapper = mount(J3TextField, {
    props: { label: "Repository", error: "Lowercase letters only.", type: "email", placeholder: "name", required: true },
    attrs: { class: "wide", style: "width: 200px", name: "repo", autocomplete: "off", maxlength: "40", "aria-describedby": "extra" },
  });
  const root = wrapper.get(".j3-text-field");
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  expect(id).toBeTruthy();
  expect(wrapper.get("label").attributes("for")).toBe(id);
  expect(wrapper.get("label").text()).toBe("Repository");
  expect(input.attributes()).toMatchObject({ type: "email", placeholder: "name", name: "repo", autocomplete: "off", maxlength: "40", "aria-invalid": "true" });
  expect(input.attributes("required")).toBeDefined();
  expect(input.attributes("aria-describedby")).toBe(`${id}-error extra`);
  const error = wrapper.get(".j3-text-field-error");
  expect(error.attributes()).toMatchObject({ id: `${id}-error`, role: "alert" });
  expect(error.text()).toBe("× Lowercase letters only.");
  expect(error.get('[aria-hidden="true"]').text()).toBe("×");
  expect(wrapper.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--invalid");
  // class and style stay on the root; nothing else does.
  expect(root.classes()).toContain("wide");
  expect(root.attributes("style")).toContain("width: 200px");
  expect(root.attributes("name")).toBeUndefined();
  expect(input.classes()).not.toContain("wide");
});

it("J3TextField alone takes an id attribute for its input", () => {
  const wrapper = mount(J3TextField, { props: { label: "Repository" }, attrs: { id: "repo" } });
  expect(wrapper.get("input").attributes("id")).toBe("repo");
  expect(wrapper.get("label").attributes("for")).toBe("repo");
  expect(wrapper.get(".j3-text-field").attributes("id")).toBeUndefined();
});

it.each([["J3TextField", J3TextField], ["J3Textarea", J3Textarea]] as const)("%s inside J3Field takes the field's id, description, invalid, required and disabled and drops its own label", (_name, component) => {
  const wrapper = mount(J3Field, {
    props: { label: "Release tag", hint: "Pushed with the release.", required: true, error: "" },
    slots: { default: () => h(component, { modelValue: "v5.0.0", label: "Ignored" }) },
  });
  const control = wrapper.get("input, textarea");
  const id = control.attributes("id")!;
  expect(wrapper.get(".j3-field-label").attributes("for")).toBe(id);
  expect(wrapper.findAll("label")).toHaveLength(1);
  expect(control.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(control.attributes("required")).toBeDefined();
  expect(control.attributes("aria-invalid")).toBeUndefined();
  expect(control.attributes("disabled")).toBeUndefined();
});

it("A J3Field's control takes its wiring: the field's id, describing line, invalid and required, and no label of its own", async () => {
  const wrapper = mount(J3Field, {
    props: { label: "Release tag", hint: "Pushed with the release.", error: "Tag taken.", required: true },
    slots: { default: () => h(J3TextField, { modelValue: "v5.0.0" }) },
  });
  const fieldLabel = wrapper.get(".j3-field-head label");
  const control = wrapper.get("input");
  expect(control.attributes("id")).toBe(fieldLabel.attributes("for"));
  expect(control.attributes("aria-describedby")).toBeTruthy();
  expect(control.attributes("aria-invalid")).toBe("true");
  expect(control.attributes("required")).toBeDefined();
  expect(wrapper.find(".j3-text-field-label").exists()).toBe(false);
});

it("Sibling v-ifs in a J3Field: the incoming control is wired in either source order (#222 review a3.1b)", async () => {
  for (const textareaFirst of [true, false]) {
    const wrapper = mount(FieldSiblings, { props: { textareaFirst }, attachTo: document.body });
    const wired = (control: ReturnType<typeof wrapper.get>) => {
      expect(control.attributes("id"), `textarea first: ${textareaFirst}`).toBe(wrapper.get(".j3-field-head label").attributes("for"));
      expect(control.attributes("aria-describedby"), `textarea first: ${textareaFirst}`).toBeTruthy();
      expect(control.attributes("aria-invalid"), `textarea first: ${textareaFirst}`).toBe("true");
    };
    wired(wrapper.get("input"));
    (wrapper.vm as unknown as { multi: boolean }).multi = true;
    await nextTick();
    wired(wrapper.get("textarea"));
    (wrapper.vm as unknown as { multi: boolean }).multi = false;
    await nextTick();
    wired(wrapper.get("input"));
    wrapper.unmount();
  }
});

it.each([["J3TextField", J3TextField], ["J3Textarea", J3Textarea]] as const)("%s inside an invalid J3Field and a disabled J3Fieldset is invalid and disabled", async (_name, component) => {
  const error = ref("Write one line.");
  const wrapper = mount(defineComponent(() => () => h(J3Fieldset, { legend: "Release", disabled: true }, () =>
    h(J3Field, { label: "Notes", error: error.value }, () => h(component, { modelValue: "" })))));
  const control = wrapper.get("input, textarea");
  const id = control.attributes("id")!;
  expect(control.attributes("aria-invalid")).toBe("true");
  expect(control.attributes("aria-describedby")).toBe(`${id}-message`);
  expect((control.element as HTMLInputElement).disabled).toBe(true);
  const box = wrapper.get(".j3-text-field-box, .j3-textarea-box").classes();
  expect(box.some(name => name.endsWith("-box--invalid"))).toBe(true);
  expect(box.some(name => name.endsWith("-box--disabled"))).toBe(true);
  error.value = "";
  await nextTick();
  expect(control.attributes("aria-invalid")).toBeUndefined();
});

it.each([["J3TextField", J3TextField], ["J3Textarea", J3Textarea]] as const)("%s alone with no label, aria-label or aria-labelledby warns in development; named ones do not", (_name, component) => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const named = (text: string) => warn.mock.calls.map(args => String(args[0])).filter(message => message.includes(text));
  mount(component);
  expect(named("accessible name")).toHaveLength(1);
  mount(component, { props: { label: "Notes" } });
  mount(component, { attrs: { "aria-label": "Notes" } });
  mount(component, { attrs: { "aria-labelledby": "heading" } });
  mount(J3Field, { props: { label: "Notes" }, slots: { default: () => h(component) } });
  expect(named("accessible name")).toHaveLength(1);
});

it("J3TextField disabled is skipped and emits nothing; read-only stays focusable and shows no clear ×", async () => {
  const disabled = mount(J3TextField, { props: { label: "Tag", modelValue: "v5", disabled: true, clearable: true }, attachTo: document.body });
  expect(disabled.get("input").element.disabled).toBe(true);
  expect(disabled.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--disabled");
  expect(disabled.find(".j3-text-field-clear").exists()).toBe(false);
  const readonly = mount(J3TextField, { props: { label: "Tag", modelValue: "v5", readonly: true, clearable: true }, attachTo: document.body });
  const input = readonly.get("input");
  expect(input.attributes("readonly")).toBeDefined();
  expect(input.element.disabled).toBe(false);
  expect(readonly.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--readonly");
  expect(readonly.find(".j3-text-field-clear").exists()).toBe(false);
  input.element.focus();
  expect(document.activeElement).toBe(input.element);
});

it("J3TextField clearable shows a named clear × only while there is a value, which empties it and refocuses the input", async () => {
  const wrapper = mount(J3TextField, { props: { label: "Repository", modelValue: "", clearable: true }, attachTo: document.body });
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
  expect(wrapper.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--action");
  await wrapper.setProps({ modelValue: "theme" });
  const clear = wrapper.get(".j3-text-field-clear");
  expect(clear.attributes()).toMatchObject({ type: "button", "aria-label": "Clear Repository" });
  await clear.trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([[""]]);
  expect(document.activeElement).toBe(wrapper.get("input").element);
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
});

it("J3TextField keeps one status outside the busy box and changes only its text (#236)", async () => {
  vi.useFakeTimers();
  const wrapper = mount(J3TextField, { props: { label: "Amount" } });
  const status = wrapper.get("[role=status]").element;
  expect(status.textContent).toBe("");
  await vi.advanceTimersByTimeAsync(40);
  for (let round = 0; round < 2; round++) {
    await wrapper.setProps({ loading: true });
    expect(status.textContent).toBe("Checking");
    expect(status.closest("[aria-busy=true]")).toBeNull();
    expect(wrapper.findAll("[role=status]").map(found => found.element)).toEqual([status]);
    await wrapper.setProps({ loading: false });
    expect(status.textContent).toBe("");
    expect(wrapper.get("[role=status]").element).toBe(status);
  }
});

it("J3TextField that mounts loading draws an empty status and fills it two frames later (#236)", async () => {
  vi.useFakeTimers();
  const wrapper = mount(J3TextField, { props: { label: "Amount", loading: true } });
  const status = wrapper.get("[role=status]").element;
  expect(status.textContent).toBe("");
  await vi.advanceTimersByTimeAsync(16);
  expect(status.textContent).toBe("");
  await vi.advanceTimersByTimeAsync(16);
  expect(status.textContent).toBe("Checking");
  expect(wrapper.get("[role=status]").element).toBe(status);
});

it("J3TextField loading sets aria-busy, draws the arc and says Checking; prefix and suffix sit around the input", async () => {
  vi.useFakeTimers();
  const wrapper = mount(J3TextField, { props: { label: "Amount", loading: true }, slots: { prefix: () => "S/", suffix: () => "PEN" } });
  expect(wrapper.get(".j3-text-field-box").attributes("aria-busy")).toBe("true");
  expect(wrapper.get(".j3-text-field-busy").attributes("aria-hidden")).toBe("true");
  await vi.advanceTimersByTimeAsync(40);
  expect(wrapper.get("[role=status]").text()).toBe("Checking");
  const box = [...wrapper.get(".j3-text-field-box").element.children].map(el => el.className.split(" ").at(-1));
  expect(box).toEqual(["j3-text-field-addon--prefix", "j3-text-field-input", "j3-text-field-busy", "j3-text-field-addon--suffix"]);
  const idle = mount(J3TextField, { props: { label: "Amount" } });
  expect(idle.get(".j3-text-field-box").attributes("aria-busy")).toBeUndefined();
  expect(idle.find(".j3-text-field-addon").exists()).toBe(false);
});

it("J3TextField and J3Textarea expose focus()", () => {
  const field = mount(J3TextField, { props: { label: "Tag" }, attachTo: document.body });
  (field.vm as unknown as { focus(): void }).focus();
  expect(document.activeElement).toBe(field.get("input").element);
  const area = mount(J3Textarea, { props: { label: "Notes" }, attachTo: document.body });
  (area.vm as unknown as { focus(): void }).focus();
  expect(document.activeElement).toBe(area.get("textarea").element);
});

it("J3Textarea: v-model, exactly rows lines tall, maxLength, lang and Control or Command plus Enter to submit", async () => {
  const wrapper = mount(J3Textarea, { props: { label: "Notes", modelValue: "Plain notes.", maxLength: 500, lang: "es" } });
  const area = wrapper.get("textarea");
  expect(area.element.value).toBe("Plain notes.");
  expect(area.attributes()).toMatchObject({ rows: "3", maxlength: "500", lang: "es" });
  expect(area.element.style.height).toBe("62px");
  await wrapper.setProps({ rows: 5 });
  expect(area.element.style.height).toBe("98px");
  await area.setValue("Line one\nLine two");
  expect(wrapper.emitted("update:modelValue")).toEqual([["Line one\nLine two"]]);
  await area.trigger("keydown", { key: "Enter" });
  expect(wrapper.emitted("submit")).toBeUndefined();
  await area.trigger("keydown", { key: "Enter", ctrlKey: true });
  await area.trigger("keydown", { key: "Enter", metaKey: true });
  expect(wrapper.emitted("submit")).toEqual([["Line one\nLine two"], ["Line one\nLine two"]]);
});

it("J3Textarea alone: label, error, read-only and disabled", async () => {
  const wrapper = mount(J3Textarea, { props: { label: "Notes", error: "Summary required.", readonly: true } });
  const area = wrapper.get("textarea");
  const id = area.attributes("id")!;
  expect(wrapper.get("label").attributes("for")).toBe(id);
  expect(wrapper.get("label").text()).toBe("Notes");
  expect(area.attributes("aria-invalid")).toBe("true");
  expect(area.attributes("aria-describedby")).toBe(`${id}-error`);
  expect(wrapper.get(".j3-textarea-error").attributes()).toMatchObject({ id: `${id}-error`, role: "alert" });
  expect(area.attributes("readonly")).toBeDefined();
  await wrapper.setProps({ readonly: false, disabled: true, error: "" });
  expect(area.element.disabled).toBe(true);
  expect(area.attributes("aria-invalid")).toBeUndefined();
  expect(wrapper.get(".j3-textarea-box").classes()).toContain("j3-textarea-box--disabled");
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3TextField, { label: "Repository", modelValue: "theme", error: "Lowercase letters only.", clearable: true, loading: true }),
    h(J3Textarea, { label: "Notes", modelValue: "Plain notes.", readonly: true }),
    h(J3Field, { label: "Release tag", hint: "Pushed with the release." }, () => h(J3TextField, { modelValue: "v5.0.0" })),
    h(J3Field, { label: "Summary", error: "Summary required." }, () => h(J3Textarea, { modelValue: "" })),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const ids = Array.from(html.matchAll(/<(?:input|textarea)[^>]* id="([^"]+)"/g), match => match[1]);
  expect(ids).toHaveLength(4);
  expect(new Set(ids).size).toBe(4);
  for (const id of ids) expect(html).toContain(`for="${id}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  const controls = [...host.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")];
  expect(controls.map(control => control.id)).toEqual(ids);
  expect(controls.map(control => control.value)).toEqual(["theme", "Plain notes.", "v5.0.0", ""]);
  app.unmount();
  host.remove();
});

it("A control swapped for another inside a J3Field in one render (v-if/v-else or a new key) takes the field's wiring (#222 review a2.1)", async () => {
  const multiline = ref(false);
  const generation = ref(0);
  const Host = defineComponent(() => () => h(J3Field, { label: "Release notes", hint: "One line.", error: "Write one line." }, () =>
    multiline.value ? h(J3Textarea, { key: `area-${generation.value}`, modelValue: "" }) : h(J3TextField, { key: `line-${generation.value}`, modelValue: "" })));
  const wrapper = mount(Host, { attachTo: document.body });
  const label = () => wrapper.get(".j3-field-head label");
  const wired = (control: ReturnType<typeof wrapper.get>) => {
    expect(control.attributes("id")).toBe(label().attributes("for"));
    expect(control.attributes("aria-describedby")).toBeTruthy();
    expect(control.attributes("aria-invalid")).toBe("true");
  };
  wired(wrapper.get("input"));
  multiline.value = true;
  await nextTick();
  wired(wrapper.get("textarea"));
  expect(wrapper.find(".j3-textarea-label").exists()).toBe(false);
  generation.value++;
  await nextTick();
  wired(wrapper.get("textarea"));
  multiline.value = false;
  await nextTick();
  wired(wrapper.get("input"));
  expect(wrapper.find(".j3-text-field-label").exists()).toBe(false);
});

it("Inside a J3Field the clear × is named Clear and the field's label; alone it is named Clear and its own label (#222 review a2.2)", async () => {
  const inField = mount(J3Field, { props: { label: "Release tag" }, slots: { default: () => h(J3TextField, { modelValue: "v5.0.0", clearable: true }) }, attachTo: document.body });
  const clear = inField.get(".j3-text-field-clear");
  const label = inField.get(".j3-field-head label");
  expect(label.attributes("id")).toBeTruthy();
  expect(clear.attributes("aria-label")).toBe("Clear");
  expect(clear.attributes("aria-labelledby")).toBe(`${clear.attributes("id")} ${label.attributes("id")}`);
  const alone = mount(J3TextField, { props: { label: "Release tag", modelValue: "v5.0.0", clearable: true } });
  expect(alone.get(".j3-text-field-clear").attributes("aria-label")).toBe("Clear Release tag");
  expect(alone.get(".j3-text-field-clear").attributes("aria-labelledby")).toBeUndefined();
});

for (const [name, Control, selector] of [["J3TextField", J3TextField, "input"], ["J3Textarea", J3Textarea, "textarea"]] as const) {
  it(`${name}: autocomplete, name, inputmode and modelModifiers are declared props; the first three reach the control, the modifiers do not`, () => {
    const wrapper = mount(Control, {
      props: { label: "Repository", autocomplete: "username", name: "repo", inputmode: "email", modelModifiers: { trim: true } },
    });
    expect(wrapper.props()).toMatchObject({ autocomplete: "username", name: "repo", inputmode: "email", modelModifiers: { trim: true } });
    const control = wrapper.get(selector);
    expect(control.attributes()).toMatchObject({ autocomplete: "username", name: "repo", inputmode: "email" });
    expect(control.attributes("modelmodifiers")).toBeUndefined();
    expect(wrapper.get(`.j3-${name === "J3TextField" ? "text-field" : "textarea"}`).attributes("modelmodifiers")).toBeUndefined();
  });

  it(`${name}: v-model.lazy sends the value on change, not on every keystroke`, async () => {
    const value = ref("");
    const Host = defineComponent(() => () => h(Control, {
      label: "Repository", modelValue: value.value, modelModifiers: { lazy: true }, "onUpdate:modelValue": (next: string) => { value.value = next; },
    }));
    const wrapper = mount(Host);
    const control = wrapper.get(selector);
    (control.element as HTMLInputElement).value = "theme";
    await control.trigger("input");
    expect(value.value).toBe("");
    await control.trigger("change");
    expect(value.value).toBe("theme");
  });

  it(`${name}: v-model.trim still strips the outer spaces with the modifiers declared`, async () => {
    const value = ref("");
    const Host = defineComponent(() => () => h(Control, {
      label: "Repository", modelValue: value.value, modelModifiers: { trim: true }, "onUpdate:modelValue": (next: string) => { value.value = next; },
    }));
    const wrapper = mount(Host);
    const control = wrapper.get(selector);
    (control.element as HTMLInputElement).value = "  theme  ";
    await control.trigger("input");
    expect(value.value).toBe("theme");
  });

  it(`${name}: a lazy draft survives a placeholder change and yields to an external model change`, async () => {
    const value = ref("seed");
    const placeholder = ref("Before");
    const wrapper = mount({
      components: { Control },
      setup: () => ({ value, placeholder }),
      template: '<Control label="Notes" v-model.lazy="value" :placeholder="placeholder" />',
    }, { attachTo: document.body });
    const control = wrapper.get(selector);
    const element = control.element as HTMLInputElement | HTMLTextAreaElement;
    element.focus();
    element.value = "pending draft";
    await control.trigger("input");
    placeholder.value = "After";
    await nextTick();
    expect(element.placeholder).toBe("After");
    expect(element.value).toBe("pending draft");
    expect(value.value).toBe("seed");
    value.value = "external";
    await nextTick();
    expect(element.value).toBe("external");
  });

  it(`${name}: a replacement model-modifiers object changes timing and trims direct bindings`, async () => {
    const value = ref("seed");
    const lazy = ref(false);
    const wrapper = mount({
      components: { Control },
      setup: () => ({ value, lazy }),
      template: '<Control label="Notes" v-model="value" :model-modifiers="{ lazy, trim: true }" />',
    });
    const control = wrapper.get(selector);
    (control.element as HTMLInputElement).value = "  direct  ";
    await control.trigger("input");
    expect(value.value).toBe("direct");
    value.value = "seed";
    lazy.value = true;
    await nextTick();
    (control.element as HTMLInputElement).value = "  first  ";
    await control.trigger("input");
    expect(value.value).toBe("seed");
    await control.trigger("change");
    expect(value.value).toBe("first");
    lazy.value = false;
    await nextTick();
    (control.element as HTMLInputElement).value = "  second  ";
    await control.trigger("input");
    expect(value.value).toBe("second");
    expect((control.element as HTMLInputElement).value).toBe("  second  ");
    await control.trigger("change");
    await control.trigger("blur");
    expect((control.element as HTMLInputElement).value).toBe("second");
  });

  it.each([
    { lazy: false, edit: "  rejected  " },
    { lazy: true, edit: "  rejected  " },
    { lazy: true, edit: "  seed  " },
  ])(`${name}: blur shows the unchanged model after trim (lazy=$lazy, edit="$edit")`, async ({ lazy, edit }) => {
    const update = vi.fn();
    const wrapper = mount(Control, {
      props: { label: "Notes", modelValue: "seed", modelModifiers: { trim: true, lazy }, "onUpdate:modelValue": update },
      attachTo: document.body,
    });
    const control = wrapper.get(selector);
    const element = control.element as HTMLInputElement | HTMLTextAreaElement;
    element.focus();
    element.value = edit;
    await control.trigger("input");
    if (lazy) expect(update).not.toHaveBeenCalled();
    await control.trigger("change");
    if (edit.trim() !== "seed") expect(update).toHaveBeenCalledWith("rejected");
    element.blur();
    await nextTick();
    expect(element.value).toBe("seed");
  });
}

it.each([false, true])("J3Textarea: Ctrl+Enter submits the lazy draft without committing it (trim=%s)", async trim => {
  const value = ref("seed");
  const submit = vi.fn();
  const wrapper = mount({
    components: { J3Textarea },
    setup: () => ({ value, submit }),
    template: `<J3Textarea label="Notes" v-model${trim ? ".trim" : ""}.lazy="value" @submit="submit" />`,
  });
  const area = wrapper.get("textarea");
  area.element.value = "  pending\ndraft  ";
  await area.trigger("input");
  await area.trigger("keydown", { key: "Enter", ctrlKey: true, isComposing: true });
  expect(submit).not.toHaveBeenCalled();
  await area.trigger("keydown", { key: "Enter", ctrlKey: true });
  const expected = trim ? "pending\ndraft" : "  pending\ndraft  ";
  expect(submit).toHaveBeenCalledWith(expected);
  expect(value.value).toBe("seed");
  await area.trigger("change");
  expect(value.value).toBe(expected);
  await area.trigger("blur");
  expect(area.element.value).toBe(expected);
});

it.each(["", "seed"])("J3TextField: clear follows the lazy draft and resets both values from '%s'", async initial => {
  const value = ref(initial);
  const wrapper = mount({
    components: { J3TextField },
    setup: () => ({ value }),
    template: '<J3TextField label="Notes" v-model.lazy="value" clearable />',
  }, { attachTo: document.body });
  const input = wrapper.get("input");
  input.element.value = "";
  await input.trigger("input");
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
  input.element.value = "draft";
  await input.trigger("input");
  expect(value.value).toBe(initial);
  await wrapper.get(".j3-text-field-clear").trigger("click");
  expect(value.value).toBe("");
  expect(input.element.value).toBe("");
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
  expect(document.activeElement).toBe(input.element);
});

it.each([
  [".j3-text-field", "/ calc(1.384615rem * 0.8125)"],
  [".j3-text-field > .j3-text-field-box", "font-size: calc(0.923077rem * 0.8125)", "line-height: calc(1.692308rem * 0.8125)"],
  [".j3-text-field .j3-text-field-addon", "line-height: calc(1.230769rem * 0.8125)"],
  [".j3-text-field .j3-text-field-clear", "font-size: var(--v5-type-font-ui)"],
  [".j3-textarea .j3-textarea-input", "font-size: calc(0.923077rem * 0.8125)", "line-height: calc(1.384615rem * 0.8125)"],
])("%s keeps v1.38 text metrics (D-061)", (selector, ...metrics) => {
  const css = readUiStyles();
  const rule = css.split(`\n  ${selector} {`)[1]?.split("}")[0];
  for (const metric of metrics) expect(rule).toContain(metric);
});
