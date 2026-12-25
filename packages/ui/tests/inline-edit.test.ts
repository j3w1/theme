import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3InlineEdit } from "../src/index";
import { readUiStyles } from "./helpers/styles";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it("J3InlineEdit: reads as a button, enters edit on click, saves on Enter/Save, cancels and restores on Escape/Cancel, keeps editing on blur", async () => {
  const value = ref("Release");
  const saved: string[] = [];
  let cancels = 0;
  const Host = defineComponent(() => () => h(J3InlineEdit, {
    label: "Name",
    modelValue: value.value,
    "onUpdate:modelValue": (next: string) => { value.value = next; },
    onSave: (next: string) => { saved.push(next); },
    onCancel: () => { cancels++; },
  }));
  const wrapper = mount(Host, { attachTo: document.body });

  // Read mode
  const trigger = wrapper.get("button.j3-inline-edit-trigger");
  expect(trigger.text()).toBe("Release");
  expect(wrapper.find("input").exists()).toBe(false);

  // Enter edit mode
  await trigger.trigger("click");
  await nextTick();
  expect(wrapper.get(".j3-inline-edit").classes()).toContain("j3-inline-edit--editing");
  const input = wrapper.get("input");
  expect(input.element.value).toBe("Release");
  expect(document.activeElement).toBe(input.element);
  expect(wrapper.get("button.j3-inline-edit-save").text()).toBe("Save");
  expect(wrapper.get("button.j3-inline-edit-cancel").text()).toBe("Cancel");

  // Blur does NOT exit edit mode (v1.38 keeps Save/Cancel reachable)
  await input.setValue("Draft");
  await input.trigger("blur");
  await nextTick();
  expect(wrapper.find("input").exists()).toBe(true);
  expect(value.value).toBe("Release");

  // Escape cancels, restores original value, emits cancel, returns focus to trigger
  await input.trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(cancels).toBe(1);
  expect(value.value).toBe("Release");
  expect(wrapper.find("input").exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Re-open, edit, Enter saves, emits update:modelValue and save, returns focus to trigger
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  const input2 = wrapper.get("input");
  expect(input2.element.value).toBe("Release");
  await input2.setValue("v5.0.0");
  await input2.trigger("keydown", { key: "Enter", isComposing: true });
  expect(value.value).toBe("Release");
  await input2.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(value.value).toBe("v5.0.0");
  expect(saved).toEqual(["v5.0.0"]);
  expect(wrapper.find("input").exists()).toBe(false);
  expect(wrapper.get("button.j3-inline-edit-trigger").text()).toBe("v5.0.0");
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Save button click and Cancel button click
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input").setValue("Final");
  await wrapper.get("button.j3-inline-edit-save").trigger("click");
  await nextTick();
  expect(value.value).toBe("Final");
  expect(saved).toEqual(["v5.0.0", "Final"]);

  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input").setValue("Discarded");
  await wrapper.get("button.j3-inline-edit-cancel").trigger("click");
  await nextTick();
  expect(value.value).toBe("Final");
  expect(cancels).toBe(2);
  wrapper.unmount();
});

it("J3InlineEdit: enforces required and maxLength validation, blocks Enter/Save while invalid, shows origin chip", async () => {
  const value = ref("Release");
  const Host = defineComponent(() => () => h(J3InlineEdit, {
    label: "Product name",
    origin: "Agent guess",
    required: true,
    maxLength: 8,
    lang: "zh",
    modelValue: value.value,
    "onUpdate:modelValue": (next: string) => { value.value = next; },
  }));
  const wrapper = mount(Host, { attachTo: document.body });
  expect(wrapper.get(".j3-inline-edit-origin").text()).toBe("Agent guess");
  expect(wrapper.get("button.j3-inline-edit-trigger").attributes("lang")).toBe("zh");

  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  const input = wrapper.get("input");
  expect(input.attributes("lang")).toBe("zh");
  expect(input.attributes("required")).toBeDefined();

  // Required failure
  await input.setValue("   ");
  await nextTick();
  expect(wrapper.get('[role="alert"]').text()).toBe("× Enter a value.");
  expect(wrapper.get("button.j3-inline-edit-save").attributes("disabled")).toBeDefined();
  await input.trigger("keydown", { key: "Enter" });
  expect(wrapper.find("input").exists()).toBe(true);
  expect(value.value).toBe("Release");

  // maxLength failure
  await input.setValue("123456789");
  await nextTick();
  expect(wrapper.get('[role="alert"]').text()).toBe("× Use at most 8 characters.");
  expect(wrapper.get("button.j3-inline-edit-save").attributes("disabled")).toBeDefined();
  await input.trigger("keydown", { key: "Enter" });
  expect(wrapper.find("input").exists()).toBe(true);

  // Valid length saves
  await input.setValue("12345678");
  await nextTick();
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  expect(wrapper.get("button.j3-inline-edit-save").attributes("disabled")).toBeUndefined();
  await input.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(value.value).toBe("12345678");
  expect(wrapper.find("input").exists()).toBe(false);
  wrapper.unmount();
});

it("J3InlineEdit: placeholder and fallback text when empty, disabled and readonly block editing", async () => {
  const empty = mount(J3InlineEdit, { props: { label: "Name", modelValue: "", placeholder: "Add name" } });
  expect(empty.get("button.j3-inline-edit-trigger").text()).toBe("Add name");
  const bare = mount(J3InlineEdit, { props: { label: "Name", modelValue: "" } });
  expect(bare.get("button.j3-inline-edit-trigger").text()).toBe("Edit");

  const disabled = mount(J3InlineEdit, { props: { label: "Name", modelValue: "Release", disabled: true } });
  expect(disabled.get("button.j3-inline-edit-trigger").attributes("disabled")).toBeDefined();
  await disabled.get("button.j3-inline-edit-trigger").trigger("click");
  expect(disabled.find("input").exists()).toBe(false);

  const readonly = mount(J3InlineEdit, { props: { label: "Name", modelValue: "Release", readonly: true } });
  expect(readonly.get("button.j3-inline-edit-trigger").attributes("disabled")).toBeDefined();
  await readonly.get("button.j3-inline-edit-trigger").trigger("click");
  expect(readonly.find("input").exists()).toBe(false);
});

it("J3InlineEdit: wires through J3Field and J3Fieldset in read and edit modes", async () => {
  const disabled = ref(false);
  const error = ref("Name already taken.");
  const wrapper = mount(defineComponent(() => () => h(J3Fieldset, { legend: "Details", disabled: disabled.value }, () =>
    h(J3Field, { label: "Release name", hint: "Short identifier.", error: error.value, required: true }, () =>
      h(J3InlineEdit, { modelValue: "Release" })))), { attachTo: document.body });
  const fieldLabel = wrapper.get(".j3-field-head label");
  const trigger = wrapper.get("button.j3-inline-edit-trigger");
  const id = fieldLabel.attributes("for")!;
  expect(trigger.attributes("id")).toBe(id);
  expect(trigger.attributes("aria-invalid")).toBe("true");
  expect(trigger.attributes("aria-describedby")).toBe(`${id}-message`);

  // Enter edit mode inside J3Field: J3TextField drops its own label and takes the field's id/describedBy/invalid
  await trigger.trigger("click");
  await nextTick();
  const input = wrapper.get("input");
  expect(input.attributes("id")).toBe(id);
  expect(wrapper.findAll("label")).toHaveLength(1);
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("required")).toBeDefined();

  // Disabling the enclosing fieldset exits edit mode and disables the trigger
  disabled.value = true;
  await nextTick();
  expect(wrapper.find("input").exists()).toBe(false);
  expect(wrapper.get("button.j3-inline-edit-trigger").attributes("disabled")).toBeDefined();
  wrapper.unmount();
});

it("J3InlineEdit: supports controlled v-model:editing with focus transfers on open, cancel and save, and exposes focus() (a2.2)", async () => {
  const editing = ref(false);
  const value = ref("Release");
  const Host = defineComponent(() => () => h(J3InlineEdit, {
    label: "Name",
    modelValue: value.value,
    "onUpdate:modelValue": (next: string) => { value.value = next; },
    editing: editing.value,
    "onUpdate:editing": (next: boolean) => { editing.value = next; },
  }));
  const wrapper = mount(Host, { attachTo: document.body });
  expect(wrapper.find("input").exists()).toBe(false);

  // User-initiated open in controlled mode transfers focus to input once rendered
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  expect(editing.value).toBe(true);
  expect(wrapper.find("input").exists()).toBe(true);
  expect(document.activeElement).toBe(wrapper.get("input").element);

  // Cancel in controlled mode restores focus to read trigger
  await wrapper.get("input").trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(editing.value).toBe(false);
  expect(wrapper.find("input").exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Save in controlled mode restores focus to read trigger
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("input").element);
  await wrapper.get("input").setValue("v5.1.0");
  await wrapper.get("button.j3-inline-edit-save").trigger("click");
  await nextTick();
  expect(editing.value).toBe(false);
  expect(value.value).toBe("v5.1.0");
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Unchanged false binding keeps trigger mounted on click and does not leak pending focus to a later prop toggle
  const locked = mount(J3InlineEdit, { props: { label: "Name", modelValue: "Release", editing: false }, attachTo: document.body });
  await locked.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  expect(locked.emitted("update:editing")).toEqual([[true]]);
  expect(locked.find("button.j3-inline-edit-trigger").exists()).toBe(true);
  (locked.vm as unknown as { focus(): void }).focus();
  expect(document.activeElement).toBe(locked.get("button.j3-inline-edit-trigger").element);
  locked.unmount();
  wrapper.unmount();
});

it("J3InlineEdit: handles Escape on Save and Cancel buttons while keeping native Enter on buttons, and merges caller onKeydown (a2.3, a2.14)", async () => {
  const value = ref("Release");
  const keys: string[] = [];
  let cancels = 0;
  const Host = defineComponent(() => () => h(J3InlineEdit, {
    label: "Name",
    modelValue: value.value,
    "onUpdate:modelValue": (next: string) => { value.value = next; },
    onCancel: () => { cancels++; },
    onKeydown: (event: KeyboardEvent) => { keys.push(event.key); },
  }));
  const wrapper = mount(Host, { attachTo: document.body });

  // Open edit mode and press Escape on Save button
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input").setValue("Unsaved");
  const saveBtn = wrapper.get("button.j3-inline-edit-save");
  (saveBtn.element as HTMLButtonElement).focus();
  await saveBtn.trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(cancels).toBe(1);
  expect(value.value).toBe("Release");
  expect(wrapper.find("input").exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Re-open edit mode and press Escape on Cancel button
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  const cancelBtn = wrapper.get("button.j3-inline-edit-cancel");
  (cancelBtn.element as HTMLButtonElement).focus();
  await cancelBtn.trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(cancels).toBe(2);
  expect(wrapper.find("input").exists()).toBe(false);
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // Re-open edit mode: caller onKeydown still runs in edit mode, and Enter on Cancel button is NOT hijacked as save
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  const input = wrapper.get("input");
  await input.setValue("Updated");
  await input.trigger("keydown", { key: "a" });
  expect(keys).toContain("a");
  const cancelBtn2 = wrapper.get("button.j3-inline-edit-cancel");
  const enterEvent = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
  cancelBtn2.element.dispatchEvent(enterEvent);
  await nextTick();
  expect(enterEvent.defaultPrevented).toBe(false);
  expect(wrapper.find("input").exists()).toBe(true);
  expect(value.value).toBe("Release");

  // Enter on input triggers caller onKeydown AND saves
  await input.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(keys).toContain("Enter");
  expect(value.value).toBe("Updated");
  wrapper.unmount();
});

it("J3InlineEdit: renders its own error node inside J3Field with hint so aria-describedby has no dangling IDs (a2.4)", async () => {
  const wrapper = mount(defineComponent(() => () =>
    h(J3Field, { label: "Release name", hint: "Short identifier." }, () =>
      h(J3InlineEdit, { modelValue: "Release", error: "Name already taken." }))), { attachTo: document.body });

  const trigger = wrapper.get("button.j3-inline-edit-trigger");
  const describedBy = (trigger.attributes("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  expect(describedBy.length).toBe(2);
  for (const id of describedBy) {
    expect(document.getElementById(id), `missing aria-describedby target #${id}`).not.toBeNull();
  }
  expect(wrapper.get(".j3-inline-edit-error").text()).toBe("× Name already taken.");
  expect(wrapper.get(".j3-field-hint").text()).toBe("Short identifier.");

  // Edit mode also keeps every aria-describedby target present in the DOM
  await trigger.trigger("click");
  await nextTick();
  const input = wrapper.get("input");
  const editDescribedBy = (input.attributes("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
  expect(editDescribedBy.length).toBe(2);
  for (const id of editDescribedBy) {
    expect(document.getElementById(id), `missing edit aria-describedby target #${id}`).not.toBeNull();
  }
  wrapper.unmount();
});

it("J3InlineEdit: propagates selectable=false and selectable='all' to read trigger and edit field (a2.9)", async () => {
  for (const mode of [false, "all"] as const) {
    const wrapper = mount(J3InlineEdit, {
      props: { label: "Name", modelValue: "Release", selectable: mode },
      attachTo: document.body,
    });
    expect(wrapper.get(".j3-inline-edit").attributes("data-j3-selectable")).toBe(String(mode));
    expect(wrapper.get("button.j3-inline-edit-trigger").attributes("data-j3-selectable")).toBe(String(mode));
    await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
    await nextTick();
    expect(wrapper.get(".j3-text-field").attributes("data-j3-selectable")).toBe(String(mode));
    wrapper.unmount();
  }
});

it("J3InlineEdit: SSR renders stable markup and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3InlineEdit, { label: "Name", modelValue: "Release", origin: "Workspace" }),
    h(J3InlineEdit, { label: "Editing", modelValue: "Release", editing: true }),
    h(J3Field, { label: "Branch", hint: "Default target." }, () => h(J3InlineEdit, { modelValue: "main" })),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  expect(html).toContain('data-j3-cmp="J3InlineEdit"');
  expect(html).toContain("j3-inline-edit-trigger");
  expect(html).toContain("j3-inline-edit--editing");
  vi.unstubAllGlobals();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map(a => String(a[0])).filter(t => /hydration|mismatch/i.test(t))).toEqual([]);
  app.unmount();
  host.remove();
});

it("J3InlineEdit: writes every font, font-size and line-height in rem/tokens with no px (A16, D-056, D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/([^{}]*\.j3-inline-edit[^{}]*)\{([^}]*)\}/g)].map(m => m[2]);
  expect(rules.length).toBeGreaterThan(0);
  const textDecls = rules.flatMap(body => body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(textDecls.length).toBeGreaterThan(0);
  for (const decl of textDecls) expect(decl).not.toMatch(/\dpx\b/i);
  expect(css).toContain("font-size: calc(0.923077rem * 0.8125);");
  expect(css).toContain("line-height: calc(1.384615rem * 0.8125);");
});

it("J3InlineEdit: moves focus on delayed controlled transitions and programmatic prop changes while focused inside, without stealing external focus (a4.2)", async () => {
  const editing = ref(false);
  const value = ref("Release");
  const requested: boolean[] = [];
  const Host = defineComponent(() => () => h("div", [
    h("button", { id: "outside-btn", type: "button" }, "Outside"),
    h(J3InlineEdit, {
      label: "Name",
      modelValue: value.value,
      "onUpdate:modelValue": (next: string) => { value.value = next; },
      editing: editing.value,
      "onUpdate:editing": (next: boolean) => { requested.push(next); },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const outside = wrapper.get("#outside-btn").element as HTMLButtonElement;

  // 1. Delayed controlled open: clicking focused trigger, parent applies editing=true on a later tick
  const trigger = wrapper.get("button.j3-inline-edit-trigger");
  (trigger.element as HTMLButtonElement).focus();
  await trigger.trigger("click");
  await nextTick();
  await nextTick();
  expect(requested).toEqual([true]);
  expect(wrapper.find("input").exists()).toBe(false);
  editing.value = true;
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("input").element);

  // 2. Delayed controlled close: Escape on input, parent applies editing=false on a later tick
  await wrapper.get("input").trigger("keydown", { key: "Escape" });
  await nextTick();
  await nextTick();
  expect(requested).toEqual([true, false]);
  editing.value = false;
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // 3. Programmatic editing toggle while focus is inside moves focus cleanly in both directions
  (wrapper.get("button.j3-inline-edit-trigger").element as HTMLButtonElement).focus();
  editing.value = true;
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("input").element);

  (wrapper.get("button.j3-inline-edit-cancel").element as HTMLButtonElement).focus();
  editing.value = false;
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("button.j3-inline-edit-trigger").element);

  // 4. Programmatic editing toggle while focus is outside preserves external focus
  outside.focus();
  expect(document.activeElement).toBe(outside);
  editing.value = true;
  await nextTick();
  expect(document.activeElement).toBe(outside);
  editing.value = false;
  await nextTick();
  expect(document.activeElement).toBe(outside);

  // 5. Delayed open cancelled by user moving focus outside before parent applies editing=true
  (wrapper.get("button.j3-inline-edit-trigger").element as HTMLButtonElement).focus();
  await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
  outside.focus();
  await nextTick();
  editing.value = true;
  await nextTick();
  expect(document.activeElement).toBe(outside);
  wrapper.unmount();
});

it("J3InlineEdit: preserves shadow-root focus transitions and yields to same-update sibling focus handoff (a5.1, a5.2)", async () => {
  // a5.1: inside an open ShadowRoot, focus transfers work for click/Escape and controlled prop toggles without stealing shadow sibling focus
  const shadowHost = document.body.appendChild(document.createElement("div"));
  const shadowRoot = shadowHost.attachShadow({ mode: "open" });
  const shadowMount = shadowRoot.appendChild(document.createElement("div"));
  const shadowEditing = ref(false);
  const ShadowApp = defineComponent(() => () => h("div", [
    h("button", { id: "shadow-outside", type: "button" }, "Shadow outside"),
    h(J3InlineEdit, {
      label: "Shadow name",
      modelValue: "Release",
      editing: shadowEditing.value,
      "onUpdate:editing": (next: boolean) => { shadowEditing.value = next; },
    }),
  ]));
  const shadowWrapper = mount(ShadowApp, { attachTo: shadowMount });
  const shadowTrigger = shadowRoot.querySelector<HTMLButtonElement>("button.j3-inline-edit-trigger")!;
  shadowTrigger.focus();
  expect(shadowRoot.activeElement).toBe(shadowTrigger);

  await shadowWrapper.get("button.j3-inline-edit-trigger").trigger("click");
  await nextTick();
  expect(shadowEditing.value).toBe(true);
  const shadowInput = shadowRoot.querySelector<HTMLInputElement>("input")!;
  expect(shadowRoot.activeElement).toBe(shadowInput);

  await shadowWrapper.get("input").trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(shadowEditing.value).toBe(false);
  expect(shadowRoot.activeElement).toBe(shadowRoot.querySelector("button.j3-inline-edit-trigger"));

  // Controlled external prop changes inside shadow root move focus while focused inside, preserve sibling focus when outside
  shadowEditing.value = true;
  await nextTick();
  expect(shadowRoot.activeElement).toBe(shadowRoot.querySelector("input"));
  shadowEditing.value = false;
  await nextTick();
  expect(shadowRoot.activeElement).toBe(shadowRoot.querySelector("button.j3-inline-edit-trigger"));

  const shadowOutside = shadowRoot.querySelector<HTMLButtonElement>("#shadow-outside")!;
  shadowOutside.focus();
  shadowEditing.value = true;
  await nextTick();
  expect(shadowRoot.activeElement).toBe(shadowOutside);
  shadowWrapper.unmount();
  shadowHost.remove();

  // a5.2: closing the focused editor while revealing a sibling button whose function ref focuses it in the same Vue update
  const stepEditing = ref(true);
  const showContinue = ref(false);
  const SiblingApp = defineComponent(() => () => h("div", [
    h(J3InlineEdit, {
      label: "Step",
      modelValue: "Release",
      editing: stepEditing.value,
      "onUpdate:editing": (next: boolean) => {
        stepEditing.value = next;
        if (!next) showContinue.value = true;
      },
    }),
    showContinue.value
      ? h("button", {
          id: "continue-btn",
          type: "button",
          ref: (el: unknown) => { (el as HTMLButtonElement | null)?.focus(); },
        }, "Continue")
      : null,
  ]));
  const siblingWrapper = mount(SiblingApp, { attachTo: document.body });
  (siblingWrapper.get("input").element as HTMLInputElement).focus();
  await siblingWrapper.get("input").trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(stepEditing.value).toBe(false);
  expect(siblingWrapper.find("#continue-btn").exists()).toBe(true);
  expect(document.activeElement).toBe(siblingWrapper.get("#continue-btn").element);
  siblingWrapper.unmount();
});

it("labels a phone keyboard's Enter key done, where Enter saves, unless the app names another", async () => {
  for (const [attrs, expected] of [[{}, "done"], [{ enterkeyhint: "send" }, "send"]] as const) {
    const wrapper = mount(J3InlineEdit, { props: { label: "Name", modelValue: "Release" }, attrs, attachTo: document.body });
    await wrapper.get("button.j3-inline-edit-trigger").trigger("click");
    expect(wrapper.get("input").attributes("enterkeyhint")).toBe(expected);
    wrapper.unmount();
  }
});
