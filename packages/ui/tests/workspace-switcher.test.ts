import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, expectTypeOf, it, vi } from "vitest";
import UI, { components, J3Field, J3Provider, J3WorkspaceSwitcher, type J3WorkspaceSwitcherItem, type J3WorkspaceSwitcherProps } from "../src/index";
import { readUiStyles } from "./helpers/styles";

// Happy DOM has no layout. Give the real popover an anchor inside a non-empty viewport.
let coarse = false;
beforeEach(() => {
  coarse = false;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 112, 24));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("coarse") && coarse, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

// v1.38's example items.
const items: J3WorkspaceSwitcherItem[] = [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade · /trade" }];
const five: J3WorkspaceSwitcherItem[] = [...items, "Library", "Finance", "Archive"];

it("is exported, registered and draws J3Select's closed field with v1.38's name for the current workspace", () => {
  expect(components.J3WorkspaceSwitcher).toBe(J3WorkspaceSwitcher);
  const wrapper = mount(J3WorkspaceSwitcher, { props: { items, modelValue: "work" } });
  expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-select", "j3-workspace-switcher"]));
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.get(".j3-select-label").text()).toBe("Workspace");
  const trigger = wrapper.get("button");
  expect(trigger.text()).toBe("Workboard");
  expect(trigger.attributes()).toMatchObject({ "aria-label": "Workspace Workboard", "aria-haspopup": "listbox", "aria-expanded": "false" });
  expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  expect(mount(J3WorkspaceSwitcher, { props: { items, label: "" } }).get("button").attributes("aria-label")).toBe("Workspace Choose");
  expect(mount(J3WorkspaceSwitcher, { props: { items, label: "Project", modelValue: "trade" } }).get("button").attributes("aria-label"))
    .toBe("Project Trade · /trade");
});

it("opens a named list with the current workspace selected without a check mark, and keeps that workspace in the trigger", async () => {
  const wrapper = mount(J3WorkspaceSwitcher, { props: { items, modelValue: "trade" }, attachTo: document.body });
  await wrapper.get("button").trigger("click");
  expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");
  expect(wrapper.get("button").text()).toBe("Trade · /trade");
  expect(wrapper.get('[role="listbox"]').attributes("aria-label")).toBe("Workspace");
  const rows = wrapper.findAll('[role="option"]');
  expect(rows.map(row => row.attributes("aria-selected"))).toEqual(["false", "true"]);
  expect(rows.map(row => row.attributes("tabindex"))).toEqual(["-1", "0"]);
  expect(rows.map(row => row.find("svg").exists())).toEqual([false, false]);
  expect(wrapper.find("input").exists()).toBe(false);
  wrapper.unmount();
});

it("leaves the selected key to the parent and emits the key, then the original item for routing", async () => {
  const wrapper = mount(J3WorkspaceSwitcher, { props: { items, modelValue: "work" } });
  await wrapper.get("button").trigger("click");
  await wrapper.findAll('[role="option"]')[1].trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([["trade"]]);
  expect(wrapper.emitted("select")).toHaveLength(1);
  expect(wrapper.emitted("select")![0][0]).toBe(items[1]);
  expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  // The parent kept its key, so the current workspace did not change.
  expect(wrapper.get("button").text()).toBe("Workboard");
  await wrapper.setProps({ modelValue: "trade" });
  expect(wrapper.get("button").text()).toBe("Trade · /trade");

  const seen: unknown[] = [];
  const current = ref<string | number>(0);
  const bound = mount(() => h(J3WorkspaceSwitcher, {
    items: [{ id: 0, label: "Zero" }, "Library"], modelValue: current.value,
    "onUpdate:modelValue": (value: string | number) => { seen.push(value); current.value = value; },
    onSelect: (item: unknown) => seen.push(item),
  }));
  expect(bound.get("button").text()).toBe("Zero");
  await bound.get("button").trigger("click");
  await bound.findAll('[role="option"]')[1].trigger("click");
  expect(seen).toEqual(["Library", "Library"]);
  expect(bound.get("button").text()).toBe("Library");
});

it("skips a disabled workspace, stays closed when disabled and passes selectable and attributes through", async () => {
  const wrapper = mount(J3WorkspaceSwitcher, { props: { items: [items[0], { id: "locked", label: "Locked", disabled: true }], modelValue: "work" } });
  await wrapper.get("button").trigger("click");
  await wrapper.findAll('[role="option"]')[1].trigger("click");
  expect(wrapper.emitted("select")).toBeUndefined();

  const off = mount(J3WorkspaceSwitcher, {
    props: { items, modelValue: "work", disabled: true, selectable: true },
    attrs: { id: "switcher", class: "mine", "data-test": "x" },
  });
  expect(off.classes()).toEqual(expect.arrayContaining(["j3-workspace-switcher", "mine"]));
  expect(off.attributes("data-j3-selectable")).toBe("true");
  expect(off.get("button").attributes()).toMatchObject({ id: "switcher", "data-test": "x" });
  expect(off.get("button").attributes("disabled")).toBeDefined();
  // Vue Test Utils sends nothing to a disabled element, so dispatch the key directly.
  off.get("button").element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await nextTick();
  expect(off.find('[role="listbox"]').exists()).toBe(false);
});

it("filters in the phone sheet from five workspaces, as J3Select does, and never on a fine pointer", async () => {
  const fine = mount(J3WorkspaceSwitcher, { props: { items: five, modelValue: "work" } });
  await fine.get("button").trigger("click");
  expect(fine.find("input").exists()).toBe(false);
  fine.unmount();

  coarse = true;
  const four = mount(J3WorkspaceSwitcher, { props: { items: five.slice(0, 4), modelValue: "work" } });
  await nextTick();
  await four.get("button").trigger("click");
  expect(four.find("input").exists()).toBe(false);
  four.unmount();

  const phone = mount(J3WorkspaceSwitcher, { props: { items: five, modelValue: "work" } });
  await nextTick();
  await phone.get("button").trigger("click");
  const label = phone.get(".j3-select-sheet-filter label");
  expect(label.text()).toBe("Filter options");
  expect(phone.get("input").attributes("id")).toBe(label.attributes("for"));
  await phone.get("input").setValue("trade");
  expect(phone.findAll('[role="option"]').map(row => row.text())).toEqual(["Trade · /trade"]);
  expect(phone.get("mark").text()).toBe("Trade");
  expect(phone.get("button").text()).toBe("Workboard");
  await phone.get("input").setValue("nowhere");
  expect(phone.find('[role="listbox"]').exists()).toBe(false);
  expect(phone.text()).toContain("No matches");
  await phone.get("input").setValue("fin");
  await phone.get("input").trigger("keydown", { key: "Enter" });
  expect(phone.emitted("update:modelValue")).toEqual([["Finance"]]);
  phone.unmount();
});

it("forwards the option slot with J3Select's scope only when it is given", async () => {
  const wrapper = mount(J3WorkspaceSwitcher, {
    props: { items, modelValue: "work" },
    slots: { option: ({ option, selected }) => h("b", `${selected ? "current" : "other"} ${typeof option === "object" ? option.label : option}`) },
  });
  await wrapper.get("button").trigger("click");
  expect(wrapper.findAll("b").map(node => node.text())).toEqual(["current Workboard", "other Trade · /trade"]);
});

it("takes a J3Field's label and help in place of its own", () => {
  const wrapper = mount(() => h(J3Field, { label: "Home", hint: "Opens first" }, () => h(J3WorkspaceSwitcher, { items, modelValue: "work" })));
  const id = wrapper.get("label").attributes("for");
  expect(wrapper.find(".j3-select-label").exists()).toBe(false);
  expect(wrapper.get("button").attributes("id")).toBe(id);
  expect(wrapper.get("button").attributes("aria-labelledby")?.split(" ")).toContain(`${id}-label`);
  const help = wrapper.get("button").attributes("aria-describedby");
  expect(help && wrapper.get(`#${help}`).text()).toBe("Opens first");
});

it("hydrates server markup with the same trigger and no mismatch", async () => {
  const render = () => h(J3Provider, null, () => h(J3WorkspaceSwitcher, { items: five, modelValue: "trade" }));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(render).use(UI));
  const before = host.querySelector("button");
  expect(before?.textContent).toContain("Trade · /trade");
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp(render).use(UI);
  app.mount(host);
  expect(host.querySelector("button")).toBe(before);
  before!.click();
  await nextTick();
  expect(host.querySelector('[aria-selected="true"]')?.textContent).toContain("Trade · /trade");
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  app.unmount();
});

it("emits again for the current workspace, shows Choose for a missing key and keeps 1 apart from \"1\"", async () => {
  const wrapper = mount(J3WorkspaceSwitcher, { props: { items: [{ id: 1, label: "Number" }, { id: "1", label: "Text" }], modelValue: "1" } });
  expect(wrapper.get("button").text()).toBe("Text");
  await wrapper.get("button").trigger("click");
  await wrapper.findAll('[role="option"]')[1].trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([["1"]]);
  expect(wrapper.emitted("select")).toHaveLength(1);
  await wrapper.setProps({ modelValue: "gone" });
  expect(wrapper.get("button").text()).toBe("Choose");
});

it("has no stylesheet of its own: J3Select draws it, and J3AppBar owns the app-bar look", () => {
  expect(readUiStyles()).not.toContain("j3-workspace-switcher");
});

it("types the model from the item keys", () => {
  expectTypeOf<J3WorkspaceSwitcherProps["modelValue"]>().toEqualTypeOf<string | number | undefined>();
  const typed: J3WorkspaceSwitcherItem<"work" | "trade">[] = [{ id: "work", label: "Workboard" }];
  // @ts-expect-error An item needs a key or label the model accepts.
  typed.push({ id: "elsewhere", label: "Elsewhere" });
  // @ts-expect-error A key is a string or a number, never an object.
  const bad: J3WorkspaceSwitcherProps = { modelValue: {} };
  expect([typed, bad]).toHaveLength(2);
});
