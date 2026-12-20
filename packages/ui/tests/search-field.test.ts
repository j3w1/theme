import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3SearchField } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it("J3SearchField: v-model reads the query, emits every edit and keeps its own query without a binding", async () => {
  const value = ref("red");
  const Host = defineComponent(() => () => h(J3SearchField, { label: "Search tokens", modelValue: value.value, "onUpdate:modelValue": (next: string) => { value.value = next; } }));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  expect(input.element.value).toBe("red");
  await input.setValue("focus");
  expect(value.value).toBe("focus");
  value.value = "edge";
  await nextTick();
  expect(input.element.value).toBe("edge");
  const alone = mount(J3SearchField, { props: { label: "Search tokens" } });
  await alone.get("input").setValue("draft");
  expect(alone.emitted("update:modelValue")).toEqual([["draft"]]);
  expect(alone.get("input").element.value).toBe("draft");
});

it("J3SearchField: the lens leads, the clear × shows whenever there is a query, empties it and refocuses the input", async () => {
  const wrapper = mount(J3SearchField, { props: { label: "Search tokens", modelValue: "" }, attachTo: document.body });
  const box = wrapper.get(".j3-text-field-box");
  expect(box.classes()).toContain("j3-text-field-box--action");
  expect(box.element.firstElementChild?.classList.contains("j3-search-field-lens")).toBe(true);
  expect(box.get(".j3-search-field-lens path").attributes("d")).toBe("M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 16l5.5 5.5");
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
  await wrapper.setProps({ modelValue: "red" });
  const clear = wrapper.get(".j3-text-field-clear");
  expect(clear.attributes()).toMatchObject({ type: "button", "aria-label": "Clear Search tokens" });
  await clear.trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([[""]]);
  expect(document.activeElement).toBe(wrapper.get("input").element);
});

it("J3SearchField: Enter emits search; Escape empties a query and stops there, and passes on when there is nothing to clear", async () => {
  const outer = vi.fn();
  const query = ref("red");
  const Host = defineComponent(() => () => h("div", { onKeydown: outer }, [
    h(J3SearchField, { label: "Search tokens", modelValue: query.value, "onUpdate:modelValue": (next: string) => { query.value = next; }, onSearch: (value: string) => searched.push(value) }),
  ]));
  const searched: string[] = [];
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  await input.trigger("keydown", { key: "Enter" });
  expect(searched).toEqual(["red"]);
  await input.trigger("keydown", { key: "Escape" });
  expect(query.value).toBe("");
  expect(outer).toHaveBeenCalledTimes(1);
  await input.trigger("keydown", { key: "Escape" });
  expect(outer).toHaveBeenCalledTimes(2);
  expect(query.value).toBe("");
  await input.trigger("keydown", { key: "Enter", isComposing: true });
  expect(searched).toEqual(["red"]);
});

it("J3SearchField: count shows before the clear × and reads as the number of results", async () => {
  const wrapper = mount(J3SearchField, { props: { label: "Search tokens", modelValue: "red", count: 1234, loading: true } });
  const parts = [...wrapper.get(".j3-text-field-box").element.children].map(el => el.className.split(" ").find(name => /^j3-(?:text|search)-field-/.test(name)));
  expect(parts).toEqual(["j3-search-field-lens", "j3-text-field-input", "j3-text-field-busy", "j3-search-field-count", "j3-text-field-clear"]);
  const count = wrapper.get(".j3-search-field-count");
  expect(count.get('[aria-hidden="true"]').text()).toBe("1,234");
  expect(count.get(".j3-search-field-hidden").text()).toBe("1,234 results");
  await wrapper.setProps({ count: 1 });
  expect(count.get(".j3-search-field-hidden").text()).toBe("1 result");
  await wrapper.setProps({ count: undefined });
  expect(wrapper.find(".j3-search-field-count").exists()).toBe(false);
});

it("J3SearchField: loading sets aria-busy and names the Checking status separately from the visual arc", async () => {
  const wrapper = mount(J3SearchField, { props: { label: "Search tokens", loading: true } });
  expect(wrapper.get(".j3-text-field-box").attributes("aria-busy")).toBe("true");
  expect(wrapper.get("[role=status]").attributes("aria-label")).toBe("Checking");
  expect(wrapper.get(".j3-text-field-busy").attributes("aria-hidden")).toBe("true");
  await wrapper.setProps({ loading: false });
  expect(wrapper.get(".j3-text-field-box").attributes("aria-busy")).toBeUndefined();
});

it("J3SearchField alone: its label is for screen readers only, its error describes the input, other attributes reach the input", () => {
  const wrapper = mount(J3SearchField, {
    props: { label: "Search tokens", placeholder: "Find a token", error: "Too short.", required: true },
    attrs: { class: "wide", name: "q", autocomplete: "off" },
  });
  const root = wrapper.get(".j3-search-field");
  expect(root.classes()).toEqual(expect.arrayContaining(["j3-text-field", "j3-search-field", "wide"]));
  expect(root.attributes("data-j3-cmp")).toBe("J3SearchField");
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  const label = wrapper.get("label");
  expect(label.attributes("for")).toBe(id);
  expect(label.classes()).toContain("j3-search-field-label");
  expect(input.attributes()).toMatchObject({ type: "text", inputmode: "search", enterkeyhint: "search", placeholder: "Find a token", name: "q", autocomplete: "off", "aria-invalid": "true" });
  expect(input.attributes("required")).toBeDefined();
  expect(input.attributes("aria-describedby")).toBe(`${id}-error`);
  expect(wrapper.get(".j3-text-field-error").text()).toBe("× Too short.");
});

it("J3SearchField read-only and disabled show no clear ×; disabled is skipped and read-only stays focusable", async () => {
  const readonly = mount(J3SearchField, { props: { label: "Search tokens", modelValue: "red", readonly: true }, attachTo: document.body });
  expect(readonly.find(".j3-text-field-clear").exists()).toBe(false);
  expect(readonly.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--readonly");
  await readonly.get("input").trigger("keydown", { key: "Escape" });
  expect(readonly.emitted("update:modelValue")).toBeUndefined();
  const disabled = mount(J3SearchField, { props: { label: "Search tokens", modelValue: "red", disabled: true } });
  expect(disabled.find(".j3-text-field-clear").exists()).toBe(false);
  expect(disabled.get("input").element.disabled).toBe(true);
  expect(disabled.get(".j3-text-field-box").classes()).toContain("j3-text-field-box--disabled");
});

it("J3SearchField inside a J3Field and a disabled J3Fieldset takes the field's wiring; its clear × is named by the field's label", async () => {
  const wrapper = mount(J3Field, {
    props: { label: "Filter components", hint: "Name or task.", required: true, error: "" },
    slots: { default: () => h(J3SearchField, { modelValue: "table", label: "Ignored" }) },
  });
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  const label = wrapper.get(".j3-field-head label");
  expect(label.attributes("for")).toBe(id);
  expect(wrapper.findAll("label")).toHaveLength(1);
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("required")).toBeDefined();
  const clear = wrapper.get(".j3-text-field-clear");
  expect(clear.attributes("aria-label")).toBe("Clear");
  expect(clear.attributes("aria-labelledby")).toBe(`${clear.attributes("id")} ${label.attributes("id")}`);
  const locked = mount(defineComponent(() => () => h(J3Fieldset, { legend: "Archived", disabled: true }, () =>
    h(J3Field, { label: "Filter", error: "Bad." }, () => h(J3SearchField, { modelValue: "table" })))));
  expect(locked.get("input").element.disabled).toBe(true);
  expect(locked.get("input").attributes("aria-invalid")).toBe("true");
  expect(locked.find(".j3-text-field-clear").exists()).toBe(false);
});

it("J3SearchField exposes focus and warns in development without a name", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const wrapper = mount(J3SearchField, { props: { label: "Search tokens" }, attachTo: document.body });
  (wrapper.vm as unknown as { focus(): void }).focus();
  expect(document.activeElement).toBe(wrapper.get("input").element);
  const named = () => warn.mock.calls.map(args => String(args[0])).filter(message => message.includes("accessible name"));
  expect(named()).toHaveLength(0);
  mount(J3SearchField);
  expect(named()).toHaveLength(1);
});

it("J3SearchField renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3SearchField, { label: "Search tokens", modelValue: "red", count: 12, loading: true }),
    h(J3Field, { label: "Filter components" }, () => h(J3SearchField, { modelValue: "" })),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const ids = Array.from(html.matchAll(/<input[^>]* id="([^"]+)"/g), match => match[1]);
  expect(ids).toHaveLength(2);
  for (const id of ids) expect(html).toContain(`for="${id}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  expect([...host.querySelectorAll("input")].map(input => input.id)).toEqual(ids);
  app.unmount();
  host.remove();
});

it("keeps the same status outside the busy box and updates its text", async () => {
  const wrapper = mount(J3SearchField, { props: { label: "Search tokens" } });
  const status = wrapper.get("[role=status]").element;
  expect(status.textContent).toBe("");
  await wrapper.setProps({ loading: true });
  expect(status.closest("[aria-busy=true]")).toBeNull();
  expect(status.textContent).toBe("Checking");
  expect(wrapper.get("[role=status]").element).toBe(status);
  await wrapper.setProps({ loading: false });
  expect(status.textContent).toBe("");
  expect(wrapper.get("[role=status]").element).toBe(status);
});

it("shows zero results and leaves out an unknown count", async () => {
  const wrapper = mount(J3SearchField, { props: { label: "Find" } });
  expect(wrapper.find(".j3-search-field-count").exists()).toBe(false);
  await wrapper.setProps({ count: 0 });
  const count = wrapper.get(".j3-search-field-count");
  expect(count.get("[aria-hidden=true]").text()).toBe("0");
  expect(count.get(".j3-search-field-hidden").text()).toBe("0 results");
});

it("hides Clear when directly inside a disabled fieldset", async () => {
  const wrapper = mount(J3Fieldset, {
    props: { legend: "Archived", disabled: true },
    slots: { default: () => h(J3SearchField, { label: "Find", modelValue: "red" }) },
  });
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(false);
  expect(wrapper.get("input").element.disabled).toBe(true);
  await wrapper.setProps({ disabled: false });
  expect(wrapper.find(".j3-text-field-clear").exists()).toBe(true);
});
