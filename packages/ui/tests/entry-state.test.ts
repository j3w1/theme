import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, useTemplateRef } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// history.replaceState clears the entry's Navigation API state (#452, Analyst A199). A scroll write puts the app's back.
let memory: typeof import("../src/primitives/memory");
let own: unknown;
let replace: (data: unknown) => void;
const update = vi.fn((options: { state: unknown }) => { own = structuredClone(options.state); });
/** What a listener of the app writes while the entry is replaced. */
let onReplace: (() => void) | undefined;

beforeEach(async () => {
  let state: unknown = null;
  own = undefined;
  onReplace = undefined;
  update.mockClear();
  replace = (data) => { state = structuredClone(data); own = undefined; onReplace?.(); };
  vi.spyOn(history, "state", "get").mockImplementation(() => state);
  vi.spyOn(history, "replaceState").mockImplementation((data: unknown) => replace(data));
  vi.stubGlobal("navigation", Object.assign(new EventTarget(), {
    currentEntry: { key: "a", getState: () => structuredClone(own) },
    updateCurrentEntry: update,
  }));
  vi.resetModules();
  memory = await import("../src/primitives/memory");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function pane() {
  const wrapper = mount(defineComponent({
    setup() { memory.useScrollMemory("pane", useTemplateRef("area")); },
    render: () => h("div", { ref: "area" }),
  }));
  await nextTick();
  const scroll = (top: number) => {
    wrapper.element.scrollTop = top;
    wrapper.element.dispatchEvent(new Event("scroll"));
  };
  return { wrapper, scroll };
}
const place = () => (history.state as Record<string, unknown> | null)?.["j3:scroll:pane"];

it("writes no entry state where the app has none", async () => {
  const { wrapper, scroll } = await pane();
  scroll(10);
  expect(place()).toEqual({ top: 10, left: 0 });
  expect(update).not.toHaveBeenCalled();
  wrapper.unmount();
});

it.each([["fields", { app: "n", nested: { a: [1] } }], ["a value that takes no fields", "n"]])("puts back the app's entry state when it is %s", async (_name, value) => {
  const { wrapper, scroll } = await pane();
  own = value;
  scroll(10);
  expect(own).toEqual(value);
  expect(place()).toEqual({ top: 10, left: 0 });
  wrapper.unmount();
});

it("adds the app's fields to what was written during the replace, which wins", async () => {
  const { wrapper, scroll } = await pane();
  own = { app: "n", step: 1 };
  onReplace = () => { own = { step: 2, route: "b" }; };
  scroll(10);
  expect(own).toEqual({ app: "n", step: 2, route: "b" });
  wrapper.unmount();
});

it("leaves what was written during the replace when either value takes no fields", async () => {
  const { wrapper, scroll } = await pane();
  own = "n";
  onReplace = () => { own = { app: "new" }; };
  scroll(10);
  expect(own).toEqual({ app: "new" });
  own = { app: "n" };
  onReplace = () => { own = "new"; };
  scroll(20);
  expect(own).toBe("new");
  expect(update).not.toHaveBeenCalled();
  wrapper.unmount();
});

it("puts back an app value that takes no fields over the open groups alone", async () => {
  const { wrapper, scroll } = await pane();
  own = "n";
  onReplace = () => { own = { "j3:groups": { nav: {} } }; };
  scroll(10);
  expect(own).toBe("n");
  wrapper.unmount();
});

it("leaves the app's own replaceState alone", async () => {
  const { wrapper } = await pane();
  own = { app: "n" };
  history.replaceState({ route: 1 }, "");
  expect(own).toBeUndefined();
  expect(update).not.toHaveBeenCalled();
  wrapper.unmount();
});

it("writes nothing when replaceState throws, and keeps the place when the entry state cannot be written", async () => {
  const { wrapper, scroll } = await pane();
  own = { app: "n" };
  const works = replace;
  replace = () => { throw new DOMException("limit", "SecurityError"); };
  scroll(10);
  expect(update).not.toHaveBeenCalled();
  expect(own).toEqual({ app: "n" });
  replace = works;
  update.mockImplementationOnce(() => { throw new DOMException("no", "DataCloneError"); });
  scroll(20);
  expect(place()).toEqual({ top: 20, left: 0 });
  wrapper.unmount();
});

it("still saves the place without the Navigation API", async () => {
  vi.stubGlobal("navigation", undefined);
  const { wrapper, scroll } = await pane();
  scroll(10);
  expect(place()).toEqual({ top: 10, left: 0 });
  wrapper.unmount();
});

it("takes a second token for a write that puts entry state back", async () => {
  const { wrapper, scroll } = await pane();
  own = { app: "n" };
  for (let top = 1; top <= 60; top++) scroll(top);
  // 45 of 50 tokens may go to scroll positions, two for each write here.
  expect(vi.mocked(history.replaceState).mock.calls.length + update.mock.calls.length).toBeLessThanOrEqual(46);
  expect(own).toEqual({ app: "n" });
  wrapper.unmount();
});

it("keeps the reserve for urgent writes when each write takes two calls", async () => {
  const { wrapper, scroll } = await pane();
  own = { app: "n" };
  for (let top = 1; top <= 60; top++) scroll(top);
  expect(vi.mocked(history.replaceState).mock.calls.length + update.mock.calls.length).toBeLessThanOrEqual(45);
  wrapper.unmount();
});

it("leaves a page the app pushed during the replace alone", async () => {
  const { wrapper, scroll } = await pane();
  own = { app: "old" };
  onReplace = () => { (window as unknown as { navigation: { currentEntry: { key: string } } }).navigation.currentEntry.key = "b"; };
  scroll(10);
  expect(update).not.toHaveBeenCalled();
  expect(own).toBeUndefined();
  wrapper.unmount();
});

it("saves the place when the app's entry state cannot be read", async () => {
  const { wrapper, scroll } = await pane();
  Object.assign((window as unknown as { navigation: { currentEntry: object } }).navigation.currentEntry, { getState: () => { throw new Error("no"); } });
  scroll(10);
  expect(place()).toEqual({ top: 10, left: 0 });
  wrapper.unmount();
});

it("puts back a field named like an inherited one", async () => {
  const { wrapper, scroll } = await pane();
  own = { constructor: "app" };
  onReplace = () => { own = { step: 2 }; };
  scroll(10);
  expect(own).toEqual({ constructor: "app", step: 2 });
  wrapper.unmount();
});

it("ignores only scroll places in a state copied from another page", async () => {
  history.replaceState({
    "j3:entry": "another page",
    "j3:scroll:pane": { top: 40, left: 0 },
    "j3:scroll:closed": { top: 50, left: 0 },
    "j3:document:x": { page: 3, zoom: 125 },
    "j3:sidebar:nav": { groups: ["a"], current: "b", top: 0 },
  }, "");
  let shown: ReturnType<typeof memory.useDocumentMemory> | undefined;
  const viewer = mount(defineComponent({
    setup() { shown = memory.useDocumentMemory(() => "j3:document:x", () => undefined); },
    render: () => h("div"),
  }));
  const { wrapper, scroll } = await pane();
  expect(shown?.state.value).toEqual({ page: 3, zoom: 125 });
  expect(wrapper.element.scrollTop).toBe(0);
  scroll(10);
  expect(history.state).toEqual({
    "j3:entry": "a",
    "j3:scroll:pane": { top: 10, left: 0 },
    "j3:document:x": { page: 3, zoom: 125 },
    "j3:sidebar:nav": { groups: ["a"], current: "b", top: 0 },
  });
  wrapper.unmount();
  viewer.unmount();
});
