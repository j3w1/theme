import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { components, J3Field, J3Fieldset, J3Select } from "../src/index";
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
