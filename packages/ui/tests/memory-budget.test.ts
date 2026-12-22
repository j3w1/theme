import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, useTemplateRef } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// The budget is module state, so each test imports a fresh copy of the module.
let memory: typeof import("../src/primitives/memory");
beforeEach(async () => {
  history.replaceState(null, "");
  vi.resetModules();
  memory = await import("../src/primitives/memory");
});
afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "");
});

const Both = () => defineComponent({
  setup() {
    const sidebar = memory.useSidebarMemory("main");
    memory.useScrollMemory("pane", useTemplateRef("area"));
    return { sidebar };
  },
  render: () => h("div", { ref: "area" }),
});

it("keeps the last 5 of 50 writes from scroll positions, for a sidebar change or a press", async () => {
  const wrapper = mount(Both());
  await nextTick();
  const writes = vi.spyOn(history, "replaceState");
  const element = wrapper.element as HTMLElement;
  for (let top = 1; top <= 60; top++) {
    element.scrollTop = top;
    element.dispatchEvent(new Event("scroll"));
  }
  expect(writes).toHaveBeenCalledTimes(45);
  expect(history.state["j3:scroll:pane"]).toEqual({ top: 45, left: 0 });
  // A press flushes the pending position from the reserve before it can navigate.
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
  expect(writes).toHaveBeenCalledTimes(46);
  expect(history.state["j3:scroll:pane"]).toEqual({ top: 60, left: 0 });
  // A sidebar change still goes out at once.
  (wrapper.vm as unknown as { sidebar: { save(value: unknown): void } }).sidebar.save({ groups: ["a"], current: "a", top: 0 });
  expect(writes).toHaveBeenCalledTimes(47);
  expect(history.state["j3:sidebar:main"]).toEqual({ groups: ["a"], current: "a", top: 0 });
  // Once the reserve is spent too, presses no longer write; the value waits for a refill.
  for (let i = 0; i < 10; i++) {
    element.scrollTop = 100 + i;
    element.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
  }
  expect(writes).toHaveBeenCalledTimes(50);
  wrapper.unmount();
});

it("writes a waiting position once on pagehide, outside the budget", async () => {
  const wrapper = mount(Both());
  await nextTick();
  const element = wrapper.element as HTMLElement;
  for (let top = 1; top <= 50; top++) {
    element.scrollTop = top;
    element.dispatchEvent(new Event("scroll"));
  }
  const writes = vi.spyOn(history, "replaceState");
  window.dispatchEvent(new PageTransitionEvent("pagehide"));
  expect(writes).toHaveBeenCalledTimes(1);
  expect(history.state["j3:scroll:pane"]).toEqual({ top: 50, left: 0 });
  wrapper.unmount();
});

it("drops a waiting write when the document is gone before its timer fires (#521)", async () => {
  vi.useFakeTimers();
  try {
    const wrapper = mount(Both());
    await nextTick();
    const element = wrapper.element as HTMLElement;
    for (let top = 1; top <= 50; top++) {
      element.scrollTop = top;
      element.dispatchEvent(new Event("scroll"));
    }
    expect(vi.getTimerCount()).toBe(1);
    const writes = vi.spyOn(history, "replaceState");
    vi.stubGlobal("window", undefined);
    expect(() => vi.advanceTimersByTime(2000)).not.toThrow();
    vi.unstubAllGlobals();
    expect(writes).not.toHaveBeenCalled();
    wrapper.unmount();
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
