import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Provider, J3Segmented } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const view = ["All", "New", { label: "Changed", disabled: true }];
const checked = (wrapper: ReturnType<typeof mount>) => wrapper.findAll("button").map(button => button.attributes("aria-checked"));
const stops = (wrapper: ReturnType<typeof mount>) => wrapper.findAll("button").map(button => button.attributes("tabindex"));

it("renders a radiogroup named by its label, with one radio segment per item, one chosen", () => {
  const wrapper = mount(J3Segmented, { props: { label: "View", items: view, modelValue: "New" } });
  expect(wrapper.classes()).toContain("j3-segmented");
  expect(wrapper.attributes()).toMatchObject({ role: "radiogroup", "aria-label": "View" });
  expect(wrapper.attributes("aria-labelledby")).toBeUndefined();
  const segments = wrapper.findAll("button");
  expect(segments.map(segment => segment.text())).toEqual(["All", "New", "Changed"]);
  for (const segment of segments) expect(segment.attributes()).toMatchObject({ type: "button", role: "radio" });
  expect(checked(wrapper)).toEqual(["false", "true", "false"]);
  expect(segments.map(segment => segment.attributes("disabled"))).toEqual([undefined, undefined, ""]);
  // Each label reserves its bold width through data-text; only row starts carry data-first.
  expect(wrapper.findAll(".j3-segmented-text").map(text => text.attributes("data-text"))).toEqual(["All", "New", "Changed"]);
  expect(segments.map(segment => segment.attributes("data-first"))).toEqual(["true", undefined, undefined]);
  // Before the thumb is measured (on the server) the chosen segment fills itself: no thumb yet.
  expect(wrapper.find(".j3-segmented-thumb").exists()).toBe(false);
});

it("shows a count after the text as 1,480 in every provider locale, and reads object items like v1.38", () => {
  const wrapper = mount(() => h(J3Provider, { locale: "de-DE" }, () => h(J3Segmented, {
    label: "Issues", items: [{ label: "Open", value: "open", count: 1480 }, { title: "Closed", id: 2 }, 3], modelValue: 2,
  })));
  expect(wrapper.findAll("button").map(segment => segment.text())).toEqual(["Open 1,480", "Closed", "3"]);
  expect(checked(wrapper)).toEqual(["false", "true", "false"]);
});

it("emits update:modelValue with the value on a press, and works with v-model", async () => {
  const value = ref<string | number | undefined>("All");
  const wrapper = mount(() => h(J3Segmented, {
    label: "View", items: ["All", { label: "Open", value: 7 }], modelValue: value.value,
    "onUpdate:modelValue": (next: string | number) => (value.value = next),
  }));
  await wrapper.findAll("button")[1].trigger("click");
  expect(value.value).toBe(7);
  expect(checked(wrapper)).toEqual(["false", "true"]);
});

it("is one tab stop: the arrow keys choose and focus the next enabled segment, wrapping, and Home and End the ends", async () => {
  const value = ref<string | number | undefined>("Two");
  const wrapper = mount(() => h(J3Segmented, {
    label: "Order", items: ["One", "Two", { label: "Three", disabled: true }, "Four"], modelValue: value.value,
    "onUpdate:modelValue": (next: string | number) => (value.value = next),
  }), { attachTo: document.body });
  expect(stops(wrapper)).toEqual(["-1", "0", "-1", "-1"]);
  const segments = () => wrapper.findAll("button");
  (segments()[1].element as HTMLElement).focus();
  await segments()[1].trigger("keydown", { key: "ArrowRight" });
  expect(value.value).toBe("Four");
  expect(document.activeElement).toBe(segments()[3].element);
  expect(stops(wrapper)).toEqual(["-1", "-1", "-1", "0"]);
  await segments()[3].trigger("keydown", { key: "ArrowRight" });
  expect(value.value).toBe("One");
  await segments()[0].trigger("keydown", { key: "ArrowLeft" });
  expect(value.value).toBe("Four");
  await segments()[3].trigger("keydown", { key: "ArrowUp" });
  expect(value.value).toBe("Two");
  await segments()[1].trigger("keydown", { key: "End" });
  expect(value.value).toBe("Four");
  await segments()[3].trigger("keydown", { key: "Home" });
  expect(value.value).toBe("One");
  expect(document.activeElement).toBe(segments()[0].element);
  // Nothing chosen: the first enabled segment holds the stop.
  expect(stops(mount(J3Segmented, { props: { label: "A", items: [{ label: "x", disabled: true }, "y"] } }))).toEqual(["-1", "0"]);
  wrapper.unmount();
});

it("ignores presses and keys when disabled, and skips a disabled segment", async () => {
  const wrapper = mount(J3Segmented, { props: { label: "View", items: ["All", "New"], modelValue: "All", disabled: true } });
  expect(wrapper.findAll("button").map(segment => segment.attributes("disabled"))).toEqual(["", ""]);
  await wrapper.findAll("button")[1].trigger("click");
  await wrapper.findAll("button")[0].trigger("keydown", { key: "ArrowRight" });
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  const option = mount(J3Segmented, { props: { label: "View", items: view } });
  await option.findAll("button")[2].trigger("click");
  expect(option.emitted("update:modelValue")).toBeUndefined();
});

it("takes the J3Field's id, label, description, invalid, required and disabled state", async () => {
  const locked = ref(false);
  const wrapper = mount(() => h(J3Fieldset, { legend: "Filters", disabled: locked.value }, () => [
    h(J3Field, { label: "Issues", hint: "Archived issues are read-only.", required: true }, () => h(J3Segmented, { label: "Ignored", items: ["Open", "Closed"] })),
    h(J3Field, { label: "View", error: "Pick one." }, () => h(J3Segmented, { items: ["A"] })),
  ]));
  const [first, second] = wrapper.findAll("[role=radiogroup]");
  const [firstLabel, secondLabel] = wrapper.findAll("label");
  const id = first.attributes("id")!;
  expect(firstLabel.attributes("for")).toBe(id);
  expect(first.attributes()).toMatchObject({ "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-message`, "aria-required": "true" });
  expect(first.attributes("aria-label")).toBeUndefined();
  expect(first.attributes("aria-invalid")).toBeUndefined();
  const otherId = second.attributes("id")!;
  expect(secondLabel.attributes("for")).toBe(otherId);
  expect(second.attributes()).toMatchObject({ "aria-labelledby": `${otherId}-label`, "aria-describedby": `${otherId}-message`, "aria-invalid": "true" });
  locked.value = true;
  await nextTick();
  expect(wrapper.findAll("button.j3-segmented-option").map(segment => segment.attributes("disabled"))).toEqual(["", "", ""]);
});

it("passes every attribute to the group and keeps an id", () => {
  const wrapper = mount(J3Segmented, { props: { label: "View", items: ["A"] }, attrs: { id: "view", class: "spaced", "data-test": "x", "aria-describedby": "extra" } });
  expect(wrapper.attributes()).toMatchObject({ id: "view", "data-test": "x", "aria-describedby": "extra" });
  expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-segmented", "spaced"]));
});

it("warns in development when it has no accessible name", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  mount(J3Segmented, { props: { items: ["A"] } });
  await nextTick();
  expect(warn.mock.calls.some(args => String(args[0]).includes("J3Segmented: give it a label"))).toBe(true);
  warn.mockClear();
  mount(() => h(J3Field, { label: "View" }, () => h(J3Segmented, { items: ["A"] })));
  await nextTick();
  expect(warn).not.toHaveBeenCalled();
});

it("is chrome for selection unless the provider or the prop says otherwise", () => {
  expect(mount(J3Segmented, { props: { label: "A" } }).attributes("data-j3-selectable")).toBe("false");
  const wrapper = mount(() => h(J3Provider, { selectable: true }, () => [h(J3Segmented, { label: "A" }), h(J3Segmented, { label: "B", selectable: "all" })]));
  expect(wrapper.findAll(".j3-segmented").map(group => group.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3Field, { label: "Issues", hint: "Read-only when archived." }, () => h(J3Segmented, { items: ["Open", "Closed"], modelValue: "Closed" })),
    h(J3Segmented, { label: "View", items: view, modelValue: "All" }),
    h(J3Segmented, { label: "Locked", items: ["A", "B"], disabled: true }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const fieldId = html.match(/<div id="([^"]+)" class="j3-segmented"/)?.[1];
  expect(fieldId).toBeTruthy();
  expect(html).toContain(`for="${fieldId}"`);
  expect(html).not.toContain("j3-segmented-thumb");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  expect(host.querySelector("[role=radiogroup]")?.id).toBe(fieldId);
  expect([...host.querySelectorAll("button")].map(button => button.disabled)).toEqual([false, false, false, false, true, true, true]);
  app.unmount();
  host.remove();
});

it("writes every J3Segmented text size and line height in rem (D-056, D-061, A16)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-segmented(?![\w-])[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(3);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // v1.38's 13 px group text on an 18 px line, and the 11.5 px segment text on a 22 px line.
  expect(css.match(/\n  \.j3-segmented \{[^}]*font: ([^;]+)/)?.[1]).toBe("400 var(--v5-type-font-panel) / calc(1.384615rem * 0.8125) var(--v5-type-mono)");
  expect(css.match(/\n  \.j3-segmented > \.j3-segmented-option \{[^}]*font-size: var\(--v5-type-font-ui\);[^}]*line-height: ([^;]+);/)?.[1]).toBe("calc(1.692308rem * 0.8125)");
});

it("follows the pointer mode while mounted, keeps the choice and focus, and stops at unmount (#277)", async () => {
  const listeners = new Set<() => void>();
  const query = {
    matches: false,
    addEventListener: (_type: string, listener: () => void) => { listeners.add(listener); },
    removeEventListener: (_type: string, listener: () => void) => { listeners.delete(listener); },
  };
  const matchMedia = vi.fn(() => query);
  vi.stubGlobal("matchMedia", matchMedia);
  const wrapper = mount(J3Segmented, { props: { label: "View", items: view, modelValue: "All" }, attachTo: document.body });
  expect(matchMedia.mock.calls).toEqual([["(pointer: coarse)"]]);
  const second = () => wrapper.findAll<HTMLElement>("[role=radio]")[1].element;
  second().focus();
  for (const matches of [true, false]) {
    query.matches = matches;
    for (const listener of listeners) listener();
    await nextTick();
    await nextTick();
    expect(wrapper.find(".j3-segmented-rail").exists()).toBe(matches);
    expect(document.activeElement).toBe(second());
    expect(wrapper.get("[aria-checked=true]").text()).toBe("All");
  }
  wrapper.unmount();
  expect(listeners.size).toBe(0);
});

it("coalesces resize deliveries and cancels the pending frame on unmount", async () => {
  let deliver!: () => void;
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { deliver = callback; }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const schedule = vi.fn((_callback: FrameRequestCallback) => 42);
  const cancel = vi.fn();
  vi.stubGlobal("requestAnimationFrame", schedule);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  const wrapper = mount(J3Segmented, { props: { label: "View", items: view } });
  await nextTick();
  // Complete the initial mount frame before observing a live resize.
  schedule.mock.calls[0]?.[0](0);
  schedule.mockClear();
  deliver();
  deliver();
  wrapper.unmount();
  expect(schedule).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledWith(42);
});

it("fixes unwrapped J3Segmented root to 24 px and options to 22 px nowrap while wrapped stays auto (A69)", () => {
  const css = readUiStyles();
  const root = css.match(/\n  \.j3-segmented \{([^}]*)\}/)?.[1] ?? "";
  expect(root).toMatch(/\n    height: var\(--v5-size-control-height\);/);
  expect(root).toMatch(/\n    min-height: var\(--v5-size-control-height\);/);
  const option = css.match(/\n  \.j3-segmented > \.j3-segmented-option \{([^}]*)\}/)?.[1] ?? "";
  expect(option).toMatch(/\n    height: 22px;/);
  expect(option).toMatch(/\n    min-height: 22px;/);
  expect(option).toMatch(/\n    white-space: nowrap;/);
  const wrappedRoot = css.match(/\n  \.j3-segmented--wrapped \{([^}]*)\}/)?.[1] ?? "";
  expect(wrappedRoot).toMatch(/height: auto;/);
  const wrappedOption = css.match(/\n  \.j3-segmented--wrapped > \.j3-segmented-option \{([^}]*)\}/)?.[1] ?? "";
  expect(wrappedOption).toMatch(/height: auto;/);
});
