import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3Tabs } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const views = ["Overview", { label: "Review", disabled: true }, "Logs"];
const selected = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="tab"]').map(tab => tab.attributes("aria-selected"));
const stops = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('[role="tab"]').map(tab => tab.attributes("tabindex"));

it("renders a horizontal scroll strip containing a named tablist with one tab per item", () => {
  const wrapper = mount(J3Tabs, {
    props: { label: "Views", items: ["Overview", "Review"], modelValue: "Overview" },
  });
  expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-scroll-area", "j3-scroll-area--horizontal", "j3-tabs"]));
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Tabs");
  const viewport = wrapper.find(".j3-scroll-area-viewport");
  expect(viewport.attributes("aria-label")).toBe("Views");
  expect(viewport.attributes("tabindex")).toBe("-1");
  const tablist = wrapper.find('[role="tablist"]');
  expect(tablist.exists()).toBe(true);
  expect(tablist.attributes("aria-label")).toBe("Views");
  const tabs = wrapper.findAll('[role="tab"]');
  expect(tabs.map(tab => tab.text())).toEqual(["Overview", "Review"]);
  for (const tab of tabs) expect(tab.attributes()).toMatchObject({ type: "button", role: "tab" });
  expect(selected(wrapper)).toEqual(["true", "false"]);
  expect(stops(wrapper)).toEqual(["0", "-1"]);
  expect(wrapper.find(".j3-tabs-ink").attributes("aria-hidden")).toBe("true");
});

it("supports string, number, and object items with icons, platform marks, and locale-formatted counts", () => {
  const wrapper = mount(() =>
    h(J3Provider, { locale: "de-DE" }, () =>
      h(J3Tabs, {
        label: "Settings",
        items: [
          { label: "General", value: "gen", icon: "forms", count: 1480 },
          { title: "WeChat", id: "wx", platform: "wechat", count: 12 },
          { name: "Keys", key: "keys", count: 0 },
          42,
        ],
        modelValue: "wx",
      }),
    ),
    { global: { plugins: [UI] } },
  );
  const tabs = wrapper.findAll('[role="tab"]');
  expect(tabs.map(tab => tab.text())).toEqual(["General1.480", "WeChat12", "Keys0", "42"]);
  expect(tabs[0].find(".j3-icon").exists()).toBe(true);
  expect(tabs[1].find('[data-j3-cmp="J3PlatformMark"]').exists()).toBe(true);
  expect(tabs[0].find("small.j3-tabs-count").text()).toBe("1.480");
  expect(selected(wrapper)).toEqual(["false", "true", "false", "false"]);
  expect(stops(wrapper)).toEqual(["-1", "0", "-1", "-1"]);
});

it("supports the #item scoped slot while preserving live counts", () => {
  const wrapper = mount(J3Tabs, {
    props: {
      label: "Settings",
      items: [{ label: "General", count: 3 }, { label: "Keys", count: 8 }],
      modelValue: "Keys",
    },
    slots: {
      item: ({ item, active }) =>
        h("span", { class: "custom-tab-label" }, `${active ? "*" : ""}${typeof item === "object" ? item.label : item}`),
    },
  });
  const tabs = wrapper.findAll('[role="tab"]');
  expect(tabs[0].find(".custom-tab-label").text()).toBe("General");
  expect(tabs[0].find("small.j3-tabs-count").text()).toBe("3");
  expect(tabs[1].find(".custom-tab-label").text()).toBe("*Keys");
  expect(tabs[1].find("small.j3-tabs-count").text()).toBe("8");
});

it("emits update:modelValue with the key and select with the raw item on click", async () => {
  const value = ref<string | number | undefined>("Overview");
  const picked: unknown[] = [];
  const itemObj = { label: "Review", value: "rev", count: 4 };
  const wrapper = mount(() =>
    h(J3Tabs, {
      label: "Views",
      items: ["Overview", itemObj],
      modelValue: value.value,
      "onUpdate:modelValue": (next: string | number) => { value.value = next; },
      onSelect: (item: unknown) => { picked.push(item); },
    }),
  );
  await wrapper.findAll('[role="tab"]')[1].trigger("click");
  expect(value.value).toBe("rev");
  expect(picked).toEqual([itemObj]);
  expect(selected(wrapper)).toEqual(["false", "true"]);
});

it("provides roving tabindex and keyboard navigation (arrows, Home, End) skipping disabled tabs", async () => {
  const value = ref<string | number | undefined>("Overview");
  const selectedItems: unknown[] = [];
  const wrapper = mount(() =>
    h(J3Tabs, {
      label: "Views",
      items: ["Overview", { label: "Review", disabled: true }, "Logs", "Metrics"],
      modelValue: value.value,
      "onUpdate:modelValue": (next: string | number) => { value.value = next; },
      onSelect: (item: unknown) => { selectedItems.push(item); },
    }),
    { attachTo: document.body },
  );
  expect(stops(wrapper)).toEqual(["0", "-1", "-1", "-1"]);
  const tabs = () => wrapper.findAll('[role="tab"]');
  (tabs()[0].element as HTMLElement).focus();

  await tabs()[0].trigger("keydown", { key: "ArrowRight" });
  expect(value.value).toBe("Logs");
  expect(document.activeElement).toBe(tabs()[2].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "0", "-1"]);

  await tabs()[2].trigger("keydown", { key: "ArrowDown" });
  expect(value.value).toBe("Metrics");
  expect(document.activeElement).toBe(tabs()[3].element);

  await tabs()[3].trigger("keydown", { key: "ArrowRight" });
  expect(value.value).toBe("Overview");
  expect(document.activeElement).toBe(tabs()[0].element);

  await tabs()[0].trigger("keydown", { key: "ArrowLeft" });
  expect(value.value).toBe("Metrics");
  expect(document.activeElement).toBe(tabs()[3].element);

  await tabs()[3].trigger("keydown", { key: "ArrowUp" });
  expect(value.value).toBe("Logs");

  await tabs()[2].trigger("keydown", { key: "Home" });
  expect(value.value).toBe("Overview");

  await tabs()[0].trigger("keydown", { key: "End" });
  expect(value.value).toBe("Metrics");
  expect(selectedItems).toEqual(["Logs", "Metrics", "Overview", "Metrics", "Logs", "Overview", "Metrics"]);

  // When nothing is selected, the first enabled tab holds the tab stop.
  const noneSelected = mount(J3Tabs, {
    props: { label: "Fallback", items: [{ label: "Locked", disabled: true }, "Open"] },
  });
  expect(stops(noneSelected)).toEqual(["-1", "0"]);

  wrapper.unmount();
});

it("ignores clicks and keys on disabled tabs and when the entire strip is disabled", async () => {
  const allOff = mount(J3Tabs, {
    props: { label: "Views", items: ["Overview", "Review"], modelValue: "Overview", disabled: true },
  });
  expect(allOff.findAll('[role="tab"]').map(tab => tab.attributes("disabled"))).toEqual(["", ""]);
  expect(stops(allOff)).toEqual(["-1", "-1"]);
  await allOff.findAll('[role="tab"]')[1].trigger("click");
  await allOff.findAll('[role="tab"]')[0].trigger("keydown", { key: "ArrowRight" });
  expect(allOff.emitted("update:modelValue")).toBeUndefined();
  expect(allOff.emitted("select")).toBeUndefined();

  const oneOff = mount(J3Tabs, {
    props: { label: "Views", items: views, modelValue: "Overview" },
  });
  await oneOff.findAll('[role="tab"]')[1].trigger("click");
  expect(oneOff.emitted("update:modelValue")).toBeUndefined();
});

it("preserves selection and recovers focus when live counts update or items reorder/disable", async () => {
  const items = ref([
    { label: "General", value: "gen", count: 3 },
    { label: "Appearance", value: "app", count: 12 },
    { label: "Keys", value: "keys", count: 8 },
  ]);
  const current = ref<string | number>("app");
  const wrapper = mount(() =>
    h(J3Tabs, {
      label: "Settings",
      items: items.value,
      modelValue: current.value,
      "onUpdate:modelValue": (next: string | number) => { current.value = next; },
    }),
    { attachTo: document.body },
  );
  const tabs = () => wrapper.findAll('[role="tab"]');
  (tabs()[1].element as HTMLElement).focus();
  expect(document.activeElement).toBe(tabs()[1].element);

  // Updating live counts keeps selection and key intact.
  items.value = [
    { label: "General", value: "gen", count: 99 },
    { label: "Appearance", value: "app", count: 42 },
    { label: "Keys", value: "keys", count: 8 },
  ];
  await nextTick();
  expect(current.value).toBe("app");
  expect(selected(wrapper)).toEqual(["false", "true", "false"]);
  expect(tabs()[1].find("small.j3-tabs-count").text()).toBe("42");

  // Removing the focused tab falls back cleanly to the first enabled tab stop.
  items.value = [
    { label: "General", value: "gen", count: 99 },
    { label: "Keys", value: "keys", count: 8 },
  ];
  await nextTick();
  await nextTick();
  expect(stops(wrapper)).toEqual(["0", "-1"]);
  wrapper.unmount();
});

it("forwards caller aria-label/aria-labelledby to the tablist and root attributes to the strip", () => {
  const labelled = mount(J3Tabs, {
    props: { items: ["A", "B"], modelValue: "A" },
    attrs: { id: "custom-tabs", class: "extra-strip", "data-test": "tabs", "aria-labelledby": "tabs-heading" },
  });
  expect(labelled.attributes()).toMatchObject({ id: "custom-tabs", "data-test": "tabs" });
  expect(labelled.classes()).toContain("extra-strip");
  const tablist = labelled.find('[role="tablist"]');
  expect(tablist.attributes("aria-labelledby")).toBe("tabs-heading");
  expect(tablist.attributes("aria-label")).toBeUndefined();
  expect(labelled.find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Tabs");
});

it("defaults selection to off for chrome and honours selectable and provider overrides", () => {
  const chrome = mount(J3Tabs, { props: { label: "Views", items: ["Overview"] } });
  expect(chrome.attributes("data-j3-selectable")).toBe("false");
  const explicit = mount(J3Tabs, { props: { label: "Views", items: ["Overview"], selectable: true } });
  expect(explicit.attributes("data-j3-selectable")).toBe("true");
  const inherited = mount(() => h(J3Provider, { selectable: "all" }, () => h(J3Tabs, { label: "Views", items: ["Overview"] })));
  expect(inherited.find(".j3-tabs").attributes("data-j3-selectable")).toBe("all");
});

it("renders cleanly with Vue SSR and registers globally via J3w1UI", async () => {
  const app = createSSRApp({
    template: `<J3Provider><J3Tabs label="Views" :items="['Overview', { label: 'Review', disabled: true, count: 4 }]" model-value="Overview" /></J3Provider>`,
  }).use(UI);
  const html = await renderToString(app);
  expect(html).toContain('role="tablist"');
  expect(html).toContain('aria-label="Views"');
  expect(html).toContain('role="tab"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("disabled");
  expect(html).toContain("j3-tabs-ink");
  expect(html).not.toContain("j3-tabs-list--ink");
});

it("uses approved v5 CSS tokens with zero literal colours in j3tabs.css", () => {
  const css = readUiStyles();
  expect(css).toContain(".j3-tabs");
  expect(css).toContain(".j3-tabs-ink");
  expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
});
