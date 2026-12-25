import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3TagInput } from "../src/index";
import { readUiStyles } from "./helpers/styles";

// Happy DOM has no layout. Give the real anchored popup an anchor inside a non-empty viewport.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 234, 26));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it("J3TagInput: renders tags as removable chips, adds on Enter and comma, deduplicates and trims, removes via Backspace and remove button", async () => {
  const tags = ref<string[]>(["Review", "Draft"]);
  const Host = defineComponent(() => () => h(J3TagInput, {
    label: "Labels",
    placeholder: "Add a label",
    modelValue: tags.value,
    "onUpdate:modelValue": (next: string[]) => { tags.value = next; },
  }));
  const wrapper = mount(Host, { attachTo: document.body });
  expect(wrapper.findAll(".j3-chip").map(c => c.text())).toEqual(["Review", "Draft"]);
  const removeButtons = wrapper.findAll(".j3-chip-remove");
  expect(removeButtons.map(b => b.attributes("aria-label"))).toEqual(["Remove Review", "Remove Draft"]);

  const input = wrapper.get("input");
  expect(input.attributes("placeholder")).toBe("Add a label");

  // Add via Enter (trimmed)
  await input.setValue("  release  ");
  await input.trigger("keydown", { key: "Enter" });
  expect(tags.value).toEqual(["Review", "Draft", "release"]);
  expect(input.element.value).toBe("");

  // Duplicate is ignored and draft cleared
  await input.setValue("Review");
  await input.trigger("keydown", { key: "Enter" });
  expect(tags.value).toEqual(["Review", "Draft", "release"]);
  expect(input.element.value).toBe("");

  // Blank draft is ignored
  await input.setValue("   ");
  await input.trigger("keydown", { key: "," });
  expect(tags.value).toEqual(["Review", "Draft", "release"]);

  // Add via comma
  await input.setValue("tokens");
  await input.trigger("keydown", { key: "," });
  expect(tags.value).toEqual(["Review", "Draft", "release", "tokens"]);
  expect(input.element.value).toBe("");

  // Backspace with non-empty draft does NOT remove last tag
  await input.setValue("x");
  await input.trigger("keydown", { key: "Backspace" });
  expect(tags.value).toEqual(["Review", "Draft", "release", "tokens"]);

  // Backspace on empty draft removes last tag
  await input.setValue("");
  await input.trigger("keydown", { key: "Backspace" });
  expect(tags.value).toEqual(["Review", "Draft", "release"]);

  // Clicking a chip's remove button removes that specific tag
  await wrapper.findAll(".j3-chip-remove")[0]!.trigger("click");
  expect(tags.value).toEqual(["Draft", "release"]);

  // Composition events are ignored
  await input.setValue("wip");
  await input.trigger("keydown", { key: "Enter", isComposing: true });
  expect(tags.value).toEqual(["Draft", "release"]);
  wrapper.unmount();
});

it("J3TagInput: works uncontrolled without a v-model listener", async () => {
  const wrapper = mount(J3TagInput, { props: { label: "Labels" }, attachTo: document.body });
  const input = wrapper.get("input");
  await input.setValue("alpha");
  await input.trigger("keydown", { key: "Enter" });
  expect(wrapper.emitted("update:modelValue")).toEqual([[["alpha"]]]);
  expect(wrapper.findAll(".j3-chip").map(c => c.text())).toEqual(["alpha"]);
  await input.trigger("keydown", { key: "Backspace" });
  expect(wrapper.emitted("update:modelValue")).toEqual([[["alpha"]], [[]]]);
  expect(wrapper.findAll(".j3-chip")).toHaveLength(0);
  wrapper.unmount();
});

it("J3TagInput: filters suggestions, navigates with arrows, picks with Enter or click, closes with Escape", async () => {
  const tags = ref<string[]>(["theme"]);
  const Host = defineComponent(() => () => h(J3TagInput, {
    label: "Labels",
    modelValue: tags.value,
    suggestions: ["tokens", "tools", "theme", "Vue", "docs"],
    "onUpdate:modelValue": (next: string[]) => { tags.value = next; },
  }));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  expect(input.attributes("role")).toBe("combobox");
  expect(input.attributes("aria-autocomplete")).toBe("list");
  expect(input.attributes("aria-expanded")).toBe("false");

  // Typing "t" shows matching unselected suggestions ("tokens", "tools", NOT already-selected "theme")
  await input.setValue("t");
  await nextTick();
  expect(input.attributes("aria-expanded")).toBe("true");
  const options = wrapper.findAll('[role="option"]');
  expect(options.map(o => o.attributes("aria-label"))).toEqual(["tokens", "tools"]);

  // ArrowDown highlights first, ArrowDown highlights second, Enter adds it
  await input.trigger("keydown", { key: "ArrowDown" });
  expect(wrapper.findAll('[role="option"]')[0]!.attributes("aria-selected")).toBe("true");
  expect(input.attributes("aria-activedescendant")).toBe(wrapper.findAll('[role="option"]')[0]!.attributes("id"));
  await input.trigger("keydown", { key: "ArrowDown" });
  expect(wrapper.findAll('[role="option"]')[1]!.attributes("aria-selected")).toBe("true");
  await input.trigger("keydown", { key: "Enter" });
  expect(tags.value).toEqual(["theme", "tools"]);
  expect(input.attributes("aria-expanded")).toBe("false");

  // Reopen with "o", close with Escape without losing draft
  await input.setValue("to");
  await nextTick();
  expect(input.attributes("aria-expanded")).toBe("true");
  await input.trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(input.attributes("aria-expanded")).toBe("false");
  expect(input.element.value).toBe("to");

  // Click option adds it
  await input.setValue("v");
  await nextTick();
  await wrapper.get('[role="option"][aria-label="Vue"]').trigger("click");
  expect(tags.value).toEqual(["theme", "tools", "Vue"]);
  wrapper.unmount();
});

it("J3TagInput: alone wires label, error, required, attributes and exposes focus()", () => {
  const wrapper = mount(J3TagInput, {
    props: { label: "Labels", error: "Add at least one label.", required: true, name: "tags", autocomplete: "off" },
    attrs: { id: "custom-tags", class: "wide", style: "width: 240px", "aria-describedby": "extra" },
    attachTo: document.body,
  });
  const root = wrapper.get(".j3-tag-input");
  const input = wrapper.get("input.j3-tag-input-input");
  expect(input.attributes("id")).toBe("custom-tags");
  expect(wrapper.get("label").attributes("for")).toBe("custom-tags");
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.attributes("aria-describedby")).toBe("custom-tags-error extra");
  expect(input.attributes("aria-required")).toBe("true");
  expect(input.attributes("required")).toBeUndefined();
  expect(input.attributes("name")).toBeUndefined();
  expect(input.attributes("autocomplete")).toBe("off");
  expect(wrapper.get(".j3-tag-input-box").classes()).toContain("j3-tag-input-box--invalid");
  const err = wrapper.get(".j3-tag-input-error");
  expect(err.attributes()).toMatchObject({ id: "custom-tags-error", role: "alert" });
  expect(err.text()).toBe("× Add at least one label.");
  expect(root.classes()).toContain("wide");
  expect(root.attributes("style")).toContain("width: 240px");
  expect(root.attributes("id")).toBeUndefined();
  (wrapper.vm as unknown as { focus(): void }).focus();
  expect(document.activeElement).toBe(input.element);
  wrapper.unmount();
});

it("J3TagInput: validates and submits committed tags rather than transient draft text (a2.1)", async () => {
  const tags = ref<string[]>([]);
  const fieldTags = ref<string[]>([]);
  const Host = defineComponent(() => () => h("form", [
    h(J3TagInput, {
      class: "standalone",
      label: "Labels",
      name: "tags",
      required: true,
      modelValue: tags.value,
      "onUpdate:modelValue": (next: string[]) => { tags.value = next; },
    }),
    h(J3Field, { label: "Project tags", required: true }, () => h(J3TagInput, {
      class: "in-field",
      name: "projectTags",
      modelValue: fieldTags.value,
      "onUpdate:modelValue": (next: string[]) => { fieldTags.value = next; },
    })),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const form = wrapper.get("form").element as HTMLFormElement;
  const standaloneInput = wrapper.get(".standalone input.j3-tag-input-input");
  const fieldInput = wrapper.get(".in-field input.j3-tag-input-input");

  // Draft input never carries required or name
  expect(standaloneInput.attributes("required")).toBeUndefined();
  expect(standaloneInput.attributes("name")).toBeUndefined();
  expect(standaloneInput.attributes("aria-required")).toBe("true");
  expect(fieldInput.attributes("required")).toBeUndefined();
  expect(fieldInput.attributes("name")).toBeUndefined();
  expect(fieldInput.attributes("aria-required")).toBe("true");

  // Empty tags with uncommitted draft text is invalid and submits no draft text
  await standaloneInput.setValue("uncommitted");
  await fieldInput.setValue("draft-only");
  await nextTick();
  expect((standaloneInput.element as HTMLInputElement).checkValidity()).toBe(false);
  expect((fieldInput.element as HTMLInputElement).checkValidity()).toBe(false);
  expect(form.checkValidity()).toBe(false);
  expect(new FormData(form).getAll("tags")).toEqual([]);
  expect(new FormData(form).getAll("projectTags")).toEqual([]);

  // Committing tags makes both valid even when draft text is empty, and submits committed tags
  await standaloneInput.trigger("keydown", { key: "Enter" });
  await standaloneInput.setValue("second");
  await standaloneInput.trigger("keydown", { key: "Enter" });
  await fieldInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect((standaloneInput.element as HTMLInputElement).value).toBe("");
  expect((standaloneInput.element as HTMLInputElement).checkValidity()).toBe(true);
  expect((fieldInput.element as HTMLInputElement).checkValidity()).toBe(true);
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).getAll("tags")).toEqual(["uncommitted", "second"]);
  expect(new FormData(form).getAll("projectTags")).toEqual(["draft-only"]);

  // Removing the last committed tag makes a required tag input invalid again
  await fieldInput.trigger("keydown", { key: "Backspace" });
  await nextTick();
  expect((fieldInput.element as HTMLInputElement).checkValidity()).toBe(false);
  expect(form.checkValidity()).toBe(false);
  expect(new FormData(form).getAll("projectTags")).toEqual([]);
  wrapper.unmount();
});

it("J3TagInput: excludes popup J3ScrollArea viewport from Tab sequence and resolves active option inside panel (a2.5, a2.13)", async () => {
  const suggestions = Array.from({ length: 20 }, (_, i) => `item-${i + 1}`);
  const getByIdSpy = vi.spyOn(document, "getElementById");
  const wrapper = mount(J3TagInput, {
    props: { label: "Labels", suggestions },
    attachTo: document.body,
  });
  const input = wrapper.get("input.j3-tag-input-input");
  await input.setValue("item");
  await nextTick();
  const viewport = wrapper.get(".j3-tag-input-suggestions .j3-scroll-area-viewport");
  expect(viewport.attributes("tabindex")).toBe("-1");

  const optionEls = wrapper.findAll('[role="option"]').map(o => o.element as HTMLElement);
  const scrollSpy = vi.fn();
  optionEls[0]!.scrollIntoView = scrollSpy;
  getByIdSpy.mockClear();
  await input.trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(scrollSpy).toHaveBeenCalledWith({ block: "nearest" });
  expect(getByIdSpy).not.toHaveBeenCalled();

  // Escape inside panel closes popup and restores focus to input
  (viewport.element as HTMLElement).focus();
  await wrapper.get(".j3-tag-input-suggestions").trigger("keydown", { key: "Escape" });
  await nextTick();
  expect(input.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(input.element);
  wrapper.unmount();
});

it("J3TagInput: respects selectable=false and selectable='all' without CSS override (a2.9)", () => {
  const none = mount(J3TagInput, { props: { label: "Labels", modelValue: ["Review"], selectable: false } });
  expect(none.get(".j3-tag-input").attributes("data-j3-selectable")).toBe("false");
  expect(none.get(".j3-chip").attributes("data-j3-selectable")).toBe("false");

  const all = mount(J3TagInput, { props: { label: "Labels", modelValue: ["Review"], selectable: "all" } });
  expect(all.get(".j3-tag-input").attributes("data-j3-selectable")).toBe("all");
  expect(all.get(".j3-chip").attributes("data-j3-selectable")).toBe("all");

  const css = readUiStyles();
  const boxRule = css.match(/\.j3-tag-input\s*>\s*\.j3-tag-input-box\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(boxRule).not.toMatch(/user-select\s*:/);
});

it("J3TagInput: styles coarse-pointer [data-sheet], desktop 48dvh cap, :focus-within box frame, and disabled chip hover guard (a2.6, a2.7)", () => {
  const css = readUiStyles();
  expect(css).toContain(".j3-tag-input > .j3-tag-input-suggestions[data-sheet]");
  expect(css).toContain(".j3-tag-input > .j3-tag-input-suggestions[data-sheet]::backdrop");
  expect(css).toContain("safe-area-inset-bottom");
  expect(css).toContain("max-height: min(240px, 48dvh);");
  expect(css).toContain(".j3-tag-input > .j3-tag-input-box:focus-within");
  expect(css).toMatch(/\.j3-tag-input-box--disabled[^{]*\.j3-chip:hover/);
});

it("J3TagInput: wires through J3Field and J3Fieldset and drops its own label inside J3Field", async () => {
  const error = ref("At least one tag.");
  const wrapper = mount(defineComponent(() => () => h(J3Fieldset, { legend: "Metadata", disabled: true }, () =>
    h(J3Field, { label: "Project tags", hint: "Separate with Enter.", error: error.value, required: true }, () =>
      h(J3TagInput, { modelValue: ["Review"], label: "Ignored" })))));
  const input = wrapper.get("input");
  const fieldLabel = wrapper.get(".j3-field-head label");
  const id = input.attributes("id")!;
  expect(fieldLabel.attributes("for")).toBe(id);
  expect(wrapper.findAll("label")).toHaveLength(1);
  expect(wrapper.find(".j3-tag-input-label").exists()).toBe(false);
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("aria-required")).toBe("true");
  expect(input.attributes("required")).toBeUndefined();
  expect(input.element.disabled).toBe(true);
  expect(wrapper.get(".j3-tag-input-box").classes()).toContain("j3-tag-input-box--disabled");
  expect(wrapper.get(".j3-tag-input-box").classes()).toContain("j3-tag-input-box--invalid");
  expect(wrapper.find(".j3-chip-remove").exists()).toBe(false);
  error.value = "";
  await nextTick();
  expect(input.attributes("aria-invalid")).toBeUndefined();
});

it("J3TagInput: disabled and readonly hide chip remove buttons and refuse mutations", async () => {
  const disabled = mount(J3TagInput, { props: { label: "Labels", modelValue: ["Review", "Draft"], disabled: true } });
  expect(disabled.get("input").element.disabled).toBe(true);
  expect(disabled.get(".j3-tag-input-box").classes()).toContain("j3-tag-input-box--disabled");
  expect(disabled.findAll(".j3-chip")).toHaveLength(2);
  expect(disabled.findAll(".j3-chip-remove")).toHaveLength(0);

  const readonly = mount(J3TagInput, { props: { label: "Labels", modelValue: ["Review"], readonly: true }, attachTo: document.body });
  const input = readonly.get("input");
  expect(input.attributes("readonly")).toBeDefined();
  expect(input.element.disabled).toBe(false);
  expect(readonly.get(".j3-tag-input-box").classes()).toContain("j3-tag-input-box--readonly");
  expect(readonly.findAll(".j3-chip-remove")).toHaveLength(0);
  await input.trigger("keydown", { key: "Backspace" });
  await input.setValue("extra");
  await input.trigger("keydown", { key: "Enter" });
  expect(readonly.emitted("update:modelValue")).toBeUndefined();
  readonly.unmount();
});

it("J3TagInput: warns in development when rendered alone with no accessible name", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const hits = () => warn.mock.calls.map(a => String(a[0])).filter(m => m.includes("accessible name"));
  mount(J3TagInput);
  expect(hits()).toHaveLength(1);
  mount(J3TagInput, { props: { label: "Labels" } });
  mount(J3TagInput, { attrs: { "aria-label": "Labels" } });
  mount(J3Field, { props: { label: "Labels" }, slots: { default: () => h(J3TagInput) } });
  expect(hits()).toHaveLength(1);
});

it("J3TagInput: SSR renders stable ids and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3TagInput, { label: "Labels", modelValue: ["Review", "Draft"], placeholder: "Add a label" }),
    h(J3Field, { label: "Tags", hint: "Press Enter." }, () => h(J3TagInput, { modelValue: ["tokens"] })),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const ids = Array.from(html.matchAll(/<input[^>]* id="([^"]+)"/g), m => m[1]);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  for (const id of ids) expect(html).toContain(`for="${id}"`);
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

it("J3TagInput: writes every font, font-size and line-height in rem/tokens with no px (A16, D-056, D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/([^{}]*\.j3-tag-input[^{}]*)\{([^}]*)\}/g)].map(m => m[2]);
  expect(rules.length).toBeGreaterThan(0);
  const textDecls = rules.flatMap(body => body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(textDecls.length).toBeGreaterThan(0);
  for (const decl of textDecls) expect(decl).not.toMatch(/\dpx\b/i);
  expect(css).toContain("font-size: calc(0.923077rem * 0.8125);");
  expect(css).toContain("line-height: calc(1.384615rem * 0.8125);");
});

it("J3TagInput: forwards external form attribute to committed hidden inputs (a4.1)", async () => {
  const tags = ref(["Review", "Draft"]);
  const Host = defineComponent(() => () => h("div", [
    h("form", { id: "external-tag-form" }),
    h(J3TagInput, {
      label: "Labels",
      name: "tags",
      form: "external-tag-form",
      required: true,
      modelValue: tags.value,
      "onUpdate:modelValue": (next: string[]) => { tags.value = next; },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const form = wrapper.get("form#external-tag-form").element as HTMLFormElement;
  const hiddenInputs = wrapper.findAll('input[type="hidden"]');
  expect(hiddenInputs).toHaveLength(2);
  for (const hidden of hiddenInputs) {
    expect(hidden.attributes("form")).toBe("external-tag-form");
  }
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).getAll("tags")).toEqual(["Review", "Draft"]);

  // Adding a tag updates out-of-tree FormData; clearing all tags makes the external form invalid
  const input = wrapper.get("input.j3-tag-input-input");
  await input.setValue("Ship");
  await input.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(new FormData(form).getAll("tags")).toEqual(["Review", "Draft", "Ship"]);
  tags.value = [];
  await nextTick();
  expect(form.checkValidity()).toBe(false);
  expect(new FormData(form).getAll("tags")).toEqual([]);
  wrapper.unmount();
});

it("J3TagInput: marks its dimmed parts as disabled, and only then", async () => {
  const w = mount(J3TagInput, { props: { label: "Labels", modelValue: ["Review"], disabled: true } });
  expect(w.get(".j3-tag-input-box").attributes("aria-disabled")).toBe("true");
  await w.setProps({ disabled: false });
  expect(w.get(".j3-tag-input-box").attributes("aria-disabled")).toBeUndefined();
});
