import { readFileSync } from "node:fs";
import path from "node:path";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, expectTypeOf, it, vi } from "vitest";
import { components, J3Field, J3Fieldset, J3Popover, J3Select, type J3SelectProps } from "../src/index";
import { readUiStyles } from "./helpers/styles";

// Happy DOM has no layout. Give the real popover an anchor inside a non-empty viewport.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 112, 24));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const options = ["Lin", { title: "Chen", id: 0, disabled: true }, { name: "Yu", key: 2 }];
const props = { label: "Supplier", options };

it("accepts implicit keys only when the label can be a model value", async () => {
  const numeric: J3SelectProps<number> = { label: "Supplier", modelValue: 1, options: [{ label: "Chen", id: 0 }] };
  const implicit = { options: [{ label: "Chen" }] } as const;
  expectTypeOf(implicit).not.toMatchTypeOf<J3SelectProps<number>>();
  expectTypeOf(implicit).not.toMatchTypeOf<J3SelectProps<"Lin" | "Yu">>();
  const named: J3SelectProps<"Chen"> = { label: "Supplier", options: [{ label: "Chen" }] };
  for (const [input, expected] of [[numeric, 0], [named, "Chen"]] as const) {
    const wrapper = mount(J3Select, { props: { ...input } });
    await wrapper.get("button").trigger("click");
    await wrapper.get("[role=option]").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[expected]]);
    wrapper.unmount();
  }
});

it.each(["zzz", "Chen"])("cancels filter Enter with no enabled match for %s, except during composition", async query => {
  const wrapper = mount(J3Select, { props: { ...props, searchable: true, open: true } });
  const input = wrapper.get("input");
  await input.setValue(query);
  const enter = (isComposing: boolean) => input.element.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", cancelable: true, bubbles: true, isComposing }),
  );
  expect(enter(true)).toBe(true);
  expect(enter(false)).toBe(false);
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  expect(wrapper.emitted("update:open")).toBeUndefined();
  wrapper.unmount();
});

it("announces empty results outside the listbox and restores the list when matches return", async () => {
  const wrapper = mount(J3Select, { props: { ...props, searchable: true, open: true } });
  const input = wrapper.get("input");
  const id = input.attributes("aria-controls");
  await input.setValue("zzz");
  expect(wrapper.findAll("[role=status]").map(status => status.text())).toContain("No matches");
  expect(wrapper.find("[role=listbox]").exists()).toBe(false);
  expect(wrapper.get(`[id="${id}"]`).text()).toBe("No matches");
  await input.setValue("Yu");
  expect(wrapper.get("[role=listbox]").attributes("id")).toBe(id);
  expect(wrapper.get("[role=option]").text()).toBe("Yu");
  wrapper.unmount();
});

it.each([
  { remaining: ["Yu"], searchable: true, target: '[role=option][tabindex="0"]' },
  { remaining: [], searchable: true, target: "input" },
  { remaining: [], searchable: false, target: ".j3-select-trigger" },
])("recovers displaced option focus on $target", async ({ remaining, searchable, target }) => {
  const wrapper = mount(J3Select, { attachTo: document.body, props: { ...props, searchable } });
  await wrapper.get("button").trigger("click");
  const first = wrapper.get<HTMLButtonElement>("[role=option]").element;
  first.focus();
  expect(document.activeElement).toBe(first);
  await wrapper.setProps({ options: remaining });
  await nextTick();
  expect(document.activeElement === wrapper.get(target).element).toBe(true);
  wrapper.unmount();
});

it.each([
  { change: "an insertion", before: ["lin", "yu"], after: ["cafe", "lin", "yu"] },
  { change: "a removal", before: ["cafe", "lin", "yu"], after: ["lin", "yu"] },
])("keeps focus and choice on a surviving object-valued option after $change before it", async ({ before, after }) => {
  const values = { cafe: { id: "cafe" }, lin: { id: "lin" }, yu: { id: "yu" } };
  const names = { cafe: "Café", lin: "Lin", yu: "Yu" };
  const list = (keys: string[]) => keys.map(key => ({ label: names[key as keyof typeof names], value: values[key as keyof typeof values] }));
  const wrapper = mount(J3Select, { attachTo: document.body, props: { label: "Supplier", options: list(before), open: true } });
  const yu = wrapper.findAll<HTMLButtonElement>("[role=option]").find(option => option.text() === "Yu")!.element;
  yu.focus();
  await wrapper.setProps({ options: list(after) });
  await nextTick();
  const active = document.activeElement as HTMLButtonElement;
  expect(active.textContent).toBe("Yu");
  expect(active.getAttribute("tabindex")).toBe("0");
  active.click();
  expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([values.yu]);
  wrapper.unmount();
});

it("leaves focus assigned elsewhere during an option patch alone", async () => {
  const wrapper = mount(J3Select, { attachTo: document.body, props: { ...props, open: true } });
  const outside = document.body.appendChild(document.createElement("button"));
  wrapper.get<HTMLButtonElement>("[role=option]").element.focus();
  await wrapper.setProps({ options: ["Yu"] });
  outside.focus();
  await nextTick();
  expect(document.activeElement === outside).toBe(true);
  wrapper.unmount();
});

it("sends printable option keys to the search field without choosing", async () => {
  const wrapper = mount(J3Select, { attachTo: document.body, props: { ...props, searchable: true } });
  await wrapper.get("button").trigger("click");
  const input = wrapper.get("input");
  await input.setValue("Y");
  const option = wrapper.get<HTMLButtonElement>("[role=option]");
  option.element.focus();
  await option.trigger("keydown", { key: "u" });
  expect(input.element.value).toBe("Yu");
  expect(document.activeElement === input.element).toBe(true);
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  wrapper.unmount();
});

it("groups option counts and reserves a leading slot only for option icons with no selection check mark (D-104)", async () => {
  const items = [{ label: "Lin", count: 1234, checked: true }, { label: "Chen", icon: "search" }, "-", "Yu"];
  const wrapper = mount(J3Select, { props: { label: "Supplier", options: items, open: true } });
  expect(wrapper.findAll(".j3-select-tick")).toHaveLength(3);
  expect(wrapper.findAll(".j3-select-tick .j3-icon")).toHaveLength(1);
  expect(wrapper.findAll("[role=separator]")).toHaveLength(1);
  expect(wrapper.get("small").text()).toBe("1,234");
  wrapper.unmount();

  const plain = mount(J3Select, { props: { label: "Plain", options: ["Lin", "Chen"], modelValue: "Lin", open: true } });
  expect(plain.findAll(".j3-select-tick")).toHaveLength(0);
  expect(plain.findAll("[role=option]")[0].attributes("aria-selected")).toBe("true");
  plain.unmount();
});

it("keeps the select's selection rules in its own stylesheet in the base layer", () => {
  const css = readFileSync(path.join(import.meta.dirname, "../src/styles/components/j3select.css"), "utf8");
  const base = readFileSync(path.join(import.meta.dirname, "../src/styles/base.css"), "utf8");
  expect(base.includes(".j3-select[")).toBe(false);
  const layer = css.split("@layer j3.components")[0];
  expect(layer).toContain("@layer j3.base");
  for (const value of ["true", "false", "all"]) expect(layer).toContain(`.j3-select[data-j3-selectable="${value}"]`);
});

it("brightens only the trigger border on hover", () => {
  const rule = readUiStyles().match(/\.j3-select-trigger:not\(:disabled\):hover\s*\{([^}]+)\}/)?.[1];
  expect(rule).toContain("border-color: var(--color-v5-active)");
  expect(rule).not.toContain("background");
});

it("registers a named listbox trigger with a placeholder and an optional icon", () => {
  const wrapper = mount(J3Select, { props: { ...props, placeholder: "Pick", icon: "search", variant: "ghost" } });
  expect(components.J3Select).toBe(J3Select);
  expect(wrapper.get("button").attributes()).toMatchObject({
    "aria-label": "Supplier Pick", "aria-haspopup": "listbox", "aria-expanded": "false",
  });
  expect(wrapper.get("button").attributes("aria-controls")).toBeUndefined();
  expect(wrapper.get("button").classes()).toContain("j3-select-trigger--ghost");
  expect(wrapper.find(".j3-icon").exists()).toBe(true);
});

it("round-trips both models, skips disabled options and emits the key before the original item", async () => {
  const seen: unknown[] = [];
  const value = ref<string | number | object>("Lin");
  const open = ref(false);
  const wrapper = mount(() => h(J3Select, {
    ...props, modelValue: value.value, open: open.value,
    "onUpdate:open": (v: boolean) => { seen.push(v); open.value = v; },
    "onUpdate:modelValue": (v: typeof value.value) => { seen.push(v); value.value = v; },
    onSelect: (item: unknown) => seen.push(item),
  }));
  await wrapper.get("button").trigger("click");
  const rows = wrapper.findAll('[role="option"]');
  expect(rows.map(row => row.attributes("tabindex"))).toEqual(["0", "-1", "-1"]);
  await rows[1].trigger("click");
  expect(seen).toEqual([true]);
  await rows[2].trigger("click");
  expect(seen).toEqual([true, 2, options[2], false]);
  expect(wrapper.get("button").text()).toBe("Yu");
  open.value = true;
  await nextTick();
  expect(wrapper.get('[aria-selected="true"]').text()).toBe("Yu");
  wrapper.unmount();
});

it("uses the field label, help, required and invalid state and merges the control's own error", () => {
  const wrapper = mount(() => h(J3Field, { label: "Account", required: true, error: "Required" },
    () => h(J3Select, { ...props, error: "Choose again", "aria-describedby": "extra" })));
  const id = wrapper.get("label").attributes("for");
  expect(wrapper.find(".j3-select-label").exists()).toBe(false);
  expect(wrapper.get("button").attributes()).toMatchObject({
    id, "aria-invalid": "true", "aria-describedby": `${id}-message ${id}-error extra`,
  });
  expect(wrapper.get("button").attributes("aria-labelledby")?.split(" ")).toContain(`${id}-label`);
  expect(wrapper.get(".j3-select [role=alert]").attributes("id")).toBe(`${id}-error`);
  expect(wrapper.get(".j3-select [role=alert]").text()).toBe("× Choose again");
});

it("keeps disabled selects closed through own, field and fieldset state", async () => {
  const wrapper = mount(() => [
    h(J3Select, { ...props, disabled: true, open: true }),
    h(J3Field, { disabled: true, label: "Supplier" }, () => h(J3Select, props)),
    h(J3Fieldset, { disabled: true, legend: "Orders" }, () => h(J3Select, props)),
  ]);
  const buttons = wrapper.findAll("button");
  expect(buttons).toHaveLength(3);
  for (const button of buttons) {
    expect(button.attributes("disabled")).toBeDefined();
    await button.trigger("keydown", { key: "ArrowDown" });
  }
  expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
});

it("passes trigger and filtered option scopes and preserves object-valued keys", async () => {
  const key = { id: 1 };
  const wrapper = mount(J3Select, {
    props: { label: "City", options: [{ label: "Líma", value: key }, "Paris"], modelValue: key, searchable: true },
    slots: {
      trigger: ({ toggle, open }) => h("button", { onClick: toggle }, String(open)),
      option: ({ selected, query, highlight, option }) => h("span", [String(selected), query, highlight(typeof option === "object" ? option.label ?? "" : option)]),
    },
  });
  await wrapper.get("button").trigger("click");
  expect(wrapper.get("button").text()).toBe("true");
  await wrapper.get("input").setValue("lim");
  expect(wrapper.findAll("[role=option]")).toHaveLength(1);
  expect(wrapper.get("[role=option]").text()).toBe("truelimLíma");
  expect(wrapper.get("mark").text()).toBe("Lím");
  wrapper.unmount();
});

it("hydrates the field, trigger and error with stable ids and no mismatch", async () => {
  const render = () => h(J3Field, { label: "Supplier", hint: "Choose one" },
    () => h(J3Select, { ...props, modelValue: 2, error: "Try again" }));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(render));
  const before = host.querySelector("button");
  expect(before).toBeTruthy();
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp(render);
  app.mount(host);
  expect(host.querySelector("button")).toBe(before);
  expect(before?.id).toBe(host.querySelector("label")?.htmlFor);
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  app.unmount();
});

it("uses scalable text throughout the trigger, options and filter", () => {
  const blocks = readUiStyles().match(/[^{}]*\.j3-select[^{}]*\{[^{}]*\}/g) ?? [];
  const text = blocks.flatMap(rule => rule.match(/\b(?:font(?:-size)?|line-height)\s*:[^;}]+/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration).not.toMatch(/\dpx/);
});

it("reads each density hook with the shipped value as its fallback and keeps the label in the trigger's name (#448)", () => {
  const css = readUiStyles();
  const rule = (selector: string) =>
    css.match(new RegExp(`\\n  ${selector.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";
  const trigger = rule(".j3-select .j3-select-trigger");
  expect(trigger).toContain("min-width: var(--j3-select-trigger-min-width, 112px);");
  expect(trigger).toContain("max-width: var(--j3-select-trigger-max-width, 100%);");
  expect(rule(".j3-select .j3-select-trigger--ghost")).toContain("min-width: var(--j3-select-trigger-min-width, 0);");
  expect(rule(".j3-select .j3-select-content")).toContain("gap: var(--j3-select-content-gap, var(--v5-size-space-8));");
  expect(rule(".j3-select .j3-select-value")).toContain("max-width: var(--j3-select-value-max-width, none);");
  expect(rule(".j3-select > .j3-select-label").trim().split(/\s*;\s*/).filter(Boolean)).toEqual([
    "position: var(--j3-select-label-position, static)",
    "clip-path: var(--j3-select-label-clip-path, none)",
    "width: var(--j3-select-label-width, auto)",
    "height: var(--j3-select-label-height, auto)",
    "overflow: var(--j3-select-label-overflow, visible)",
  ]);
  expect(mount(J3Select, { props: { ...props, modelValue: "Lin" } }).get("button").attributes("aria-label")).toBe("Supplier Lin");
});

it("marks the root while it draws its own label, and only then (#448, A179)", () => {
  const marker = (own: Record<string, unknown>) =>
    mount(J3Select, { props: { ...props, ...own } }).get(".j3-select").attributes("data-j3-labelled");
  expect(marker({ label: "Supplier" })).toBe("");
  expect(marker({ label: undefined, "aria-label": "Supplier" })).toBeUndefined();
  const inField = mount(J3Field, {
    props: { label: "Supplier" }, slots: { default: () => h(J3Select, { ...props, label: "Own" }) },
  });
  expect(inField.get(".j3-select").attributes("data-j3-labelled")).toBeUndefined();
});

it("scrolls its own rows, while a popover inside an option keeps its scroll area (#586)", async () => {
  const wrapper = mount(J3Select, {
    props: { label: "Supplier", options: ["Lin"] },
    slots: { option: () => h(J3Popover, { open: true, label: "More" }, { default: () => "Details" }) },
  });
  await wrapper.get("button").trigger("click");
  const nested = wrapper.get("[role=option] .j3-popover-panel").element;
  expect([...nested.children].filter(el => el.matches(".j3-scroll-area"))).toHaveLength(1);
  // The first match is the select's own panel; the test renderer puts a transition stub around it.
  const list = wrapper.get(".j3-select-popup .j3-popover-panel").element;
  expect([...list.children].filter(el => el.matches(".j3-scroll-area"))).toHaveLength(1);
  expect(wrapper.get("[role=listbox]").element.closest(".j3-scroll-area")?.parentElement).toBe(list);
  wrapper.unmount();
});
