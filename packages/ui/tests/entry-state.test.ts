import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, useTemplateRef } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// history.replaceState clears the entry's Navigation API state (#452, Analyst A199). A scroll write puts the app's back.
let memory: typeof import("../src/primitives/memory");
let own: unknown;
let replace: (data: unknown) => void;
const update = vi.fn((options: { state: unknown }) => { own = structuredClone(options.state); });
/** What a listener of the app or of the group memory writes while the entry is replaced. */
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
  onReplace = () => { own = { step: 2, "j3:groups": { nav: {} } }; };
  scroll(10);
  expect(own).toEqual({ app: "n", step: 2, "j3:groups": { nav: {} } });
  wrapper.unmount();
});

it("puts back an app value that takes no fields over the open groups alone, and over nothing else", async () => {
  const { wrapper, scroll } = await pane();
  own = "n";
  onReplace = () => { own = { "j3:groups": { nav: {} } }; };
  scroll(10);
  expect(own).toBe("n");
  onReplace = () => { own = { app: "new" }; };
  scroll(20);
  expect(own).toEqual({ app: "new" });
  own = { app: "n" };
  onReplace = () => { own = "new"; };
  scroll(30);
  expect(own).toBe("new");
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
