import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Provider, J3RadioGroup } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sortOrder = ["Newest first", "Oldest first", { label: "Manual order (locked)", disabled: true }];
const checked = (wrapper: ReturnType<typeof mount>) => wrapper.findAll("button").map(button => button.attributes("aria-checked"));
const stops = (wrapper: ReturnType<typeof mount>) => wrapper.findAll("button").map(button => button.attributes("tabindex"));

it("renders a fieldset whose legend names a radiogroup of radio rows, one chosen", () => {
  const wrapper = mount(J3RadioGroup, { props: { legend: "Sort order", items: sortOrder, modelValue: "Oldest first" } });
  expect(wrapper.element.tagName).toBe("FIELDSET");
  expect(wrapper.classes()).toContain("j3-radio-group");
  const legend = wrapper.get("legend.j3-radio-group-legend");
  expect(legend.text()).toBe("Sort order");
  const group = wrapper.get(".j3-radio-group-list");
  expect(group.attributes()).toMatchObject({ role: "radiogroup", "aria-labelledby": legend.attributes("id") });
  expect(group.attributes("aria-invalid")).toBeUndefined();
  const rows = wrapper.findAll("button");
  expect(rows.map(row => row.text())).toEqual(["Newest first", "Oldest first", "Manual order (locked)"]);
  for (const row of rows) expect(row.attributes()).toMatchObject({ type: "button", role: "radio" });
  expect(checked(wrapper)).toEqual(["false", "true", "false"]);
  expect(rows.map(row => row.attributes("disabled"))).toEqual([undefined, undefined, ""]);
  expect(wrapper.get("button .j3-radio-mark").attributes("aria-hidden")).toBe("true");
  // label names the group when there is no legend; options replace items.
  const labelled = mount(J3RadioGroup, { props: { label: "Layout", items: ["a"], options: [{ title: "Compact", id: 3 }, { name: "Raw", key: "raw" }], modelValue: 3 } });
  expect(labelled.get("legend").text()).toBe("Layout");
  expect(labelled.findAll("button").map(row => row.text())).toEqual(["Compact", "Raw"]);
  expect(checked(labelled)).toEqual(["true", "false"]);
  expect(labelled.classes()).not.toContain("j3-radio-group--row");
  expect(mount(J3RadioGroup, { props: { label: "Layout", orientation: "horizontal" } }).classes()).toContain("j3-radio-group--row");
});

it("emits update:modelValue with the value and select with the item on a press, and works with v-model", async () => {
  const value = ref<string | number | undefined>("Newest first");
  const selected: unknown[] = [];
  const wrapper = mount(() => h(J3RadioGroup, {
    legend: "Publish", items: [{ label: "Release now", value: "now" }, { label: "Schedule for later", value: 7 }], modelValue: value.value,
    "onUpdate:modelValue": (next: string | number) => (value.value = next), onSelect: (item: unknown) => selected.push(item),
  }));
  await wrapper.findAll("button")[1].trigger("click");
  expect(value.value).toBe(7);
  expect(selected).toEqual([{ label: "Schedule for later", value: 7 }]);
  expect(checked(wrapper)).toEqual(["false", "true"]);
  await wrapper.findAll("button")[0].trigger("click");
  expect(value.value).toBe("now");
});

it("is one tab stop: the arrow keys choose and focus the next enabled row, wrapping, and Home and End the ends", async () => {
  const value = ref<string | number | undefined>();
  const wrapper = mount(() => h(J3RadioGroup, {
    legend: "Order", items: ["One", { label: "Two", disabled: true }, "Three", "Four"], modelValue: value.value,
    "onUpdate:modelValue": (next: string | number) => (value.value = next),
  }), { attachTo: document.body });
  // Nothing chosen: the first enabled row holds the tab stop.
  expect(stops(wrapper)).toEqual(["0", "-1", "-1", "-1"]);
  const rows = () => wrapper.findAll("button");
  (rows()[0].element as HTMLElement).focus();
  await rows()[0].trigger("keydown", { key: "ArrowDown" });
  expect(value.value).toBe("Three");
  expect(document.activeElement).toBe(rows()[2].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "0", "-1"]);
  await rows()[2].trigger("keydown", { key: "ArrowRight" });
  expect(value.value).toBe("Four");
  await rows()[3].trigger("keydown", { key: "ArrowDown" });
  expect(value.value).toBe("One");
  await rows()[0].trigger("keydown", { key: "ArrowUp" });
  expect(value.value).toBe("Four");
  await rows()[3].trigger("keydown", { key: "ArrowLeft" });
  expect(value.value).toBe("Three");
  await rows()[2].trigger("keydown", { key: "Home" });
  expect(value.value).toBe("One");
  await rows()[0].trigger("keydown", { key: "End" });
  expect(value.value).toBe("Four");
  expect(document.activeElement).toBe(rows()[3].element);
  // Other keys pass through.
  await rows()[3].trigger("keydown", { key: "a" });
  expect(value.value).toBe("Four");
  wrapper.unmount();
});

it("ignores presses and keys when disabled, and skips a disabled option", async () => {
  const wrapper = mount(J3RadioGroup, { props: { legend: "Order", items: ["One", "Two"], modelValue: "One", disabled: true } });
  expect(wrapper.findAll("button").map(row => row.attributes("disabled"))).toEqual(["", ""]);
  await wrapper.findAll("button")[1].trigger("click");
  await wrapper.findAll("button")[0].trigger("keydown", { key: "ArrowDown" });
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  const option = mount(J3RadioGroup, { props: { legend: "Order", items: sortOrder } });
  await option.findAll("button")[2].trigger("click");
  expect(option.emitted("update:modelValue")).toBeUndefined();
  expect(mount(J3RadioGroup, { props: { legend: "Order", required: true } }).get("[role=radiogroup]").attributes("aria-required")).toBe("true");
});

it("describes the group with its help, or its error, which marks it invalid and hides the ×", async () => {
  const wrapper = mount(J3RadioGroup, { props: { legend: "Publish", items: ["Release now"], hint: "Arrow keys move and choose." }, attachTo: document.body });
  const group = wrapper.get("[role=radiogroup]");
  const help = wrapper.get(".j3-radio-group-help");
  expect(help.attributes("role")).toBeUndefined();
  expect(group.attributes("aria-describedby")).toBe(help.attributes("id"));
  await wrapper.setProps({ error: "Choose when to publish." });
  const error = wrapper.get(".j3-radio-group-help");
  expect(error.text()).toBe("× Choose when to publish.");
  expect(error.attributes("role")).toBe("alert");
  expect(error.get('[aria-hidden="true"]').text()).toBe("×");
  expect(group.attributes("aria-describedby")).toBe(error.attributes("id"));
  expect(group.attributes("aria-invalid")).toBe("true");
  expect(wrapper.classes()).toContain("j3-radio-group--invalid");
  wrapper.unmount();
});

it("takes the J3Field's id, label, description, invalid, required and disabled state, and drops its legend", async () => {
  const locked = ref(false);
  const wrapper = mount(() => h(J3Fieldset, { legend: "Release", disabled: locked.value }, () => [
    h(J3Field, { label: "Publish", hint: "Choose one.", required: true }, () => h(J3RadioGroup, { legend: "Ignored", items: ["Now", "Later"] })),
    h(J3Field, { label: "Order", error: "Pick one." }, () => h(J3RadioGroup, { items: ["A"] })),
  ]));
  const [first, second] = wrapper.findAll("[role=radiogroup]");
  const [firstLabel, secondLabel] = wrapper.findAll("label");
  expect(wrapper.find("legend.j3-radio-group-legend").exists()).toBe(false);
  expect(wrapper.findAll(".j3-radio-group").map(group => group.element.tagName)).toEqual(["DIV", "DIV"]);
  const id = first.attributes("id")!;
  expect(firstLabel.attributes("for")).toBe(id);
  expect(first.attributes()).toMatchObject({ "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-message`, "aria-required": "true" });
  expect(first.attributes("aria-invalid")).toBeUndefined();
  const otherId = second.attributes("id")!;
  expect(secondLabel.attributes("for")).toBe(otherId);
  expect(second.attributes()).toMatchObject({ "aria-labelledby": `${otherId}-label`, "aria-describedby": `${otherId}-message`, "aria-invalid": "true" });
  expect(wrapper.findAll(".j3-radio-group")[1].classes()).toContain("j3-radio-group--invalid");
  locked.value = true;
  await nextTick();
  expect(wrapper.findAll("button.j3-radio").map(row => row.attributes("disabled"))).toEqual(["", "", ""]);
  // Its own error describes it after the field's line.
  const own = mount(() => h(J3Field, { label: "Publish", hint: "Help." }, () => h(J3RadioGroup, { items: ["A"], error: "Choose one." })));
  const group = own.get("[role=radiogroup]");
  expect(group.attributes("aria-describedby")).toBe(`${group.attributes("id")}-message ${own.get(".j3-radio-group-help").attributes("id")}`);
});

it("passes attributes to the radiogroup and class and style to the root, and keeps an id", () => {
  const wrapper = mount(J3RadioGroup, { props: { legend: "Order", items: ["A"] }, attrs: { id: "order", class: "spaced", style: "margin: 4px", "data-test": "x", "aria-describedby": "extra" } });
  expect(wrapper.classes()).toContain("spaced");
  expect(wrapper.attributes("style")).toContain("margin: 4px");
  const group = wrapper.get("[role=radiogroup]");
  expect(group.attributes()).toMatchObject({ id: "order", "data-test": "x", "aria-describedby": "extra" });
  expect(wrapper.get("legend").attributes("id")).toBe("order-legend");
});

it("renders the item slot with the item and whether it is chosen", () => {
  const wrapper = mount(J3RadioGroup, {
    props: { legend: "Order", items: ["A", "B"], modelValue: "B" },
    slots: { item: ({ item, active }: { item: unknown; active: boolean }) => h("code", `${String(item)}:${active}`) },
  });
  expect(wrapper.findAll("button code").map(code => code.text())).toEqual(["A:false", "B:true"]);
});

it("warns in development when it has no accessible name", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  mount(J3RadioGroup, { props: { items: ["A"] } });
  await nextTick();
  expect(warn.mock.calls.some(args => String(args[0]).includes("J3RadioGroup: give it a legend or label"))).toBe(true);
  warn.mockClear();
  mount(J3RadioGroup, { props: { items: ["A"] }, attrs: { "aria-label": "Order" } });
  mount(() => h(J3Field, { label: "Order" }, () => h(J3RadioGroup, { items: ["A"] })));
  await nextTick();
  expect(warn).not.toHaveBeenCalled();
});

it("is chrome for selection unless the provider or the prop says otherwise", () => {
  expect(mount(J3RadioGroup, { props: { legend: "A" } }).attributes("data-j3-selectable")).toBe("false");
  const wrapper = mount(() => h(J3Provider, { selectable: true }, () => [h(J3RadioGroup, { legend: "A" }), h(J3RadioGroup, { legend: "B", selectable: "all" })]));
  expect(wrapper.findAll(".j3-radio-group").map(group => group.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h(J3Fieldset, { legend: "Release target" }, () => [
    h(J3Field, { label: "Publish", hint: "Choose one.", required: true }, () => h(J3RadioGroup, { items: ["Now", "Later"], modelValue: "Later" })),
    h(J3RadioGroup, { legend: "Order", items: sortOrder, error: "Choose an order." }),
    h(J3RadioGroup, { label: "Layout", items: ["Compact", "Raw"], orientation: "horizontal", disabled: true, hint: "Locked." }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const fieldId = html.match(/<div id="([^"]+)" class="j3-radio-group-list"/)?.[1];
  expect(fieldId).toBeTruthy();
  expect(html).toContain(`for="${fieldId}"`);
  const errorId = html.match(/id="([^"]+)" class="j3-radio-group-help" role="alert"/)?.[1];
  expect(html).toContain(`aria-describedby="${errorId}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  const groups = [...host.querySelectorAll("[role=radiogroup]")];
  expect(groups[0].id).toBe(fieldId);
  expect(groups[1].getAttribute("aria-describedby")).toBe(errorId);
  expect([...host.querySelectorAll("button")].map(button => button.disabled)).toEqual([false, false, false, false, true, true, true]);
  app.unmount();
  host.remove();
});

it("writes every J3RadioGroup text size and line height in rem (D-056, D-061, A16)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-radio(?:-group)?(?![\w-])[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(6);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // v1.38's 13 px group text and 12 px legend and rows on an 18 px line, and the 11 px help on a 16 px line.
  expect(css.match(/\n  \.j3-radio-group \{[^}]*font: ([^;]+)/)?.[1]).toBe("400 var(--v5-type-font-panel) / calc(1.384615rem * 0.8125) var(--v5-type-mono)");
  const label = ["calc(0.923077rem * 0.8125)", "calc(1.384615rem * 0.8125)"];
  expect(css.match(/\n  \.j3-radio-group \.j3-radio \{[^}]*font-size: ([^;]+);[^}]*line-height: ([^;]+);/)?.slice(1)).toEqual(label);
  expect(css.match(/\n  \.j3-radio-group > \.j3-radio-group-legend \{[^}]*font-size: ([^;]+);[^}]*line-height: ([^;]+);/)?.slice(1)).toEqual(label);
  expect(css.match(/\n  \.j3-radio-group > \.j3-radio-group-help \{[^}]*font-size: ([^;]+);[^}]*line-height: ([^;]+);/)?.slice(1)).toEqual(["var(--v5-type-font-caption)", "calc(1.230769rem * 0.8125)"]);
});

it("keeps single-line J3RadioGroup rows 24 px at every text scale while allowing wrapped labels to grow (A68, A69)", () => {
  const wrapper = mount(J3RadioGroup, { props: { legend: "Sort order", items: sortOrder, modelValue: "Oldest first" } });
  expect(wrapper.findAll("button.j3-radio > .j3-radio-label").map(label => label.text())).toEqual(["Newest first", "Oldest first", "Manual order (locked)"]);
  const css = readUiStyles();
  const row = css.match(/\n  \.j3-radio-group \.j3-radio \{([^}]*)\}/)?.[1] ?? "";
  expect(row).toMatch(/\n    min-height: var\(--v5-size-control-height\);/);
  expect(row).not.toMatch(/\n    height:/);
  const label = css.match(/\n  \.j3-radio-group \.j3-radio-label \{([^}]*)\}/)?.[1] ?? "";
  expect(label).toMatch(/\n    min-width: 0;/);
  expect(label).toMatch(/\n    margin-block: min\(0px, round\(down, \(var\(--v5-size-control-height\) - 1lh\) \/ 2, 0\.125px\)\);/);
});
