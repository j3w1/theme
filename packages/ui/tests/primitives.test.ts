import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, useTemplateRef } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { J3Button } from "../src/index";
import { useScrollMemory, useSidebarMemory } from "../src/primitives/memory";

afterEach(() => {
  history.replaceState(null, "");
  vi.restoreAllMocks();
});

const Memory = defineComponent({
  setup() {
    const sidebar = useSidebarMemory("main");
    const restore = useScrollMemory("content", useTemplateRef("area"));
    return { sidebar, restore };
  },
  render: () => h("div", { ref: "area" }),
});

it("shares only sidebar fields, preserves router data and restores each history entry", async () => {
  history.replaceState({ router: 7 }, "");
  const first = mount(Memory);
  const other = mount(Memory);
  const selection = { groups: ["docs"], current: "ui", top: 42 };
  first.vm.sidebar.save({ ...selection, filter: "temporary" } as typeof selection);
  expect(other.vm.sidebar.state.value).toEqual(selection);
  const area = first.get("div");
  area.element.scrollTop = 11;
  area.element.scrollLeft = 9;
  await area.trigger("scroll");
  expect(other.element.scrollTop).toBe(11);
  expect(other.element.scrollLeft).toBe(9);
  const earlier = history.state;
  expect(earlier.router).toBe(7);
  expect(JSON.stringify(earlier)).not.toContain("temporary");
  history.pushState({ router: 8 }, "");
  first.vm.sidebar.restore();
  first.vm.restore();
  await nextTick();
  expect(first.element.scrollTop).toBe(0);
  expect(first.vm.sidebar.state.value.groups).toEqual([]);
  history.replaceState(earlier, "");
  window.dispatchEvent(new PopStateEvent("popstate"));
  await nextTick();
  expect(first.vm.sidebar.state.value).toEqual(selection);
  expect(first.element.scrollTop).toBe(11);
  first.unmount();
  other.unmount();
  const again = mount(Memory);
  expect(again.vm.sidebar.state.value).toEqual(selection);
  expect(again.element.scrollLeft).toBe(9);
  again.unmount();
});

it("ignores malformed positions and leaves opaque host state untouched", () => {
  history.replaceState({ "j3:sidebar:main": { groups: [null, "keep"], top: Infinity } }, "");
  const wrapper = mount(Memory);
  expect(wrapper.vm.sidebar.state.value).toEqual({ groups: ["keep"], current: null, top: 0 });
  history.replaceState("host", "");
  wrapper.vm.sidebar.save({ groups: [], top: 5, current: null });
  expect(history.state).toBe("host");
  wrapper.unmount();
});

it.each(["scroll", "lostpointercapture", "pointercancel"])("cancels press on %s and activates only on click", async type => {
  const button = mount(J3Button, { attachTo: document.body });
  const press = () => button.element.dispatchEvent(new PointerEvent("pointerdown", { isPrimary: true, pointerId: 3 }));
  press();
  button.element.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 3 }));
  expect(button.attributes("data-j3-press-cancelled")).toBe("");
  expect(button.emitted("click")).toBeUndefined();
  press();
  expect(button.attributes("data-j3-press-cancelled")).toBeUndefined();
  await button.trigger("click");
  expect(button.emitted("click")).toHaveLength(1);
  button.unmount();
});

it("removes memory listeners and keeps history failures local", () => {
  const wrapper = mount(Memory);
  vi.spyOn(history, "replaceState").mockImplementationOnce(() => { throw new DOMException("Rate limit"); });
  wrapper.vm.sidebar.save({ groups: ["a"], current: "b", top: 2 });
  const { state } = wrapper.vm.sidebar;
  expect(state.value.current).toBe("b");
  wrapper.unmount();
  window.dispatchEvent(new PopStateEvent("popstate"));
  expect(state.value.current).toBe("b");
});

const article = { groups: ["docs"], current: "article-a", top: 12 };
async function traverse(direction: "back" | "forward") {
  const moved = new Promise<void>(resolve => {
    window.addEventListener("popstate", () => resolve(), { once: true });
  });
  history[direction]();
  await moved;
  await nextTick();
}

it("shares a fallback for opaque history state without replacing the router value", async () => {
  history.pushState("router-private", "", "#opaque-a");
  const first = mount(Memory);
  const second = mount(Memory);
  try {
    first.vm.sidebar.save(article);
    expect(history.state).toBe("router-private");
    expect(first.vm.sidebar.state.value).toEqual(article);
    expect(second.vm.sidebar.state.value).toEqual(article);
    history.pushState("router-next", "", "#opaque-b");
    first.vm.sidebar.restore();
    expect(second.vm.sidebar.state.value.current).toBeNull();
    await traverse("back");
    expect(second.vm.sidebar.state.value).toEqual(article);
  } finally {
    first.unmount();
    second.unmount();
  }
});

it("clears copied UI state on push and restores each entry on traversal and pageshow", async () => {
  history.pushState({ router: "a" }, "", "#a");
  const wrapper = mount(Memory);
  try {
    wrapper.vm.sidebar.save(article);
    wrapper.element.scrollTop = 19;
    await wrapper.trigger("scroll");
    history.pushState({ ...history.state, router: "b" }, "", "#b");
    wrapper.vm.sidebar.restore();
    wrapper.vm.restore();
    await nextTick();
    expect(wrapper.vm.sidebar.state.value.current).toBeNull();
    expect(wrapper.element.scrollTop).toBe(0);
    expect(history.state.router).toBe("b");
    wrapper.vm.sidebar.save({ ...article, current: "article-b" });
    await traverse("back");
    expect(wrapper.vm.sidebar.state.value).toEqual(article);
    expect(wrapper.element.scrollTop).toBe(19);
    await traverse("forward");
    expect(wrapper.vm.sidebar.state.value.current).toBe("article-b");
    history.replaceState({ router: "c" }, "");
    window.dispatchEvent(new Event("pageshow"));
    expect(wrapper.vm.sidebar.state.value.current).toBeNull();
  } finally {
    wrapper.unmount();
  }
});

it("distinguishes repeated opaque routes with the router entry key", async () => {
  let key = "first";
  history.pushState("private", "", "#repeat");
  const wrapper = mount(defineComponent({
    setup: () => ({ sidebar: useSidebarMemory("toc", () => key) }),
    render: () => h("nav"),
  }));
  try {
    wrapper.vm.sidebar.save(article);
    history.pushState("private", "", "#repeat");
    key = "second";
    wrapper.vm.sidebar.restore();
    expect(wrapper.vm.sidebar.state.value.current).toBeNull();
    key = "first";
    await traverse("back");
    expect(wrapper.vm.sidebar.state.value).toEqual(article);
    expect(history.state).toBe("private");
  } finally {
    wrapper.unmount();
  }
});

it("isolates two opaque array entries at the same URL before and after restore", async () => {
  history.pushState(["a"], "", "#arrays");
  const first = mount(Memory);
  first.vm.sidebar.save(article);
  history.pushState(["b"], "", "#arrays");
  const next = mount(Memory);
  try {
    expect(next.vm.sidebar.state.value.current).toBeNull();
    next.vm.sidebar.restore();
    next.vm.sidebar.save({ ...article, current: "article-b" });
    await traverse("back");
    expect(history.state).toEqual(["a"]);
    expect(first.vm.sidebar.state.value).toEqual(article);
    await traverse("forward");
    expect(history.state).toEqual(["b"]);
    expect(next.vm.sidebar.state.value.current).toBe("article-b");
  } finally {
    next.unmount();
    first.unmount();
  }
});

it("shares memory across cloned opaque state when the router supplies an entry key", () => {
  const Keyed = defineComponent({
    setup: () => ({ sidebar: useSidebarMemory("cloned", () => "route-42") }),
    render: () => h("nav"),
  });
  history.pushState(["private"], "", "#cloned");
  const original = mount(Keyed);
  original.vm.sidebar.save(article);
  original.unmount();
  history.replaceState(structuredClone(history.state), "");
  const remount = mount(Keyed);
  try {
    expect(remount.vm.sidebar.state.value).toEqual(article);
    expect(history.state).toEqual(["private"]);
  } finally {
    remount.unmount();
  }
});

it("does not save clamped restoration events from a smaller pane", async () => {
  const large = mount(Memory);
  const small = mount(Memory);
  try {
    // Happy DOM has no layout. Model the smaller pane's scroll limits and
    // deliver its queued scroll event after Vue applies both coordinates.
    for (const axis of ["scrollTop", "scrollLeft"] as const) {
      let applied = 0;
      Object.defineProperty(small.element, axis, {
        get: () => applied,
        set: (value: number) => { applied = Math.min(value, 100); },
      });
    }
    large.element.scrollTop = 900;
    large.element.scrollLeft = 500;
    await large.trigger("scroll");
    expect(small.element.scrollTop).toBe(100);
    expect(small.element.scrollLeft).toBe(100);
    await small.trigger("scroll");
    expect(large.element.scrollTop).toBe(900);
    expect(large.element.scrollLeft).toBe(500);
    expect(history.state["j3:scroll:content"]).toEqual({ top: 900, left: 500 });

    small.element.scrollTop = 45;
    await small.trigger("scroll");
    expect(large.element.scrollTop).toBe(45);
    expect(large.element.scrollLeft).toBe(500);
    small.element.scrollLeft = 20;
    await small.trigger("scroll");
    expect(history.state["j3:scroll:content"]).toEqual({ top: 45, left: 20 });
  } finally {
    large.unmount();
    small.unmount();
  }
});

it("resolves function keys on every read and write in useSidebarMemory, keeps nothing for an empty function result, and leaves string calls unchanged", () => {
  history.replaceState({ router: "fn" }, "");
  let currentKey = "alpha";
  const Dynamic = defineComponent({
    setup: () => ({ sidebar: useSidebarMemory(() => currentKey) }),
    render: () => h("nav"),
  });
  const wrapper = mount(Dynamic);
  try {
    wrapper.vm.sidebar.save({ groups: ["/a"], current: "a1", top: 0 });
    expect(history.state["j3:sidebar:alpha"]).toEqual({ groups: ["/a"], current: "a1", top: 0 });

    // Switch function key to beta: read sees empty state, save writes under beta without touching alpha.
    currentKey = "beta";
    wrapper.vm.sidebar.read();
    expect(wrapper.vm.sidebar.state.value).toEqual({ groups: [], current: null, top: 0 });
    wrapper.vm.sidebar.save({ groups: ["/b"], current: "b2", top: 0 });
    expect(history.state["j3:sidebar:beta"]).toEqual({ groups: ["/b"], current: "b2", top: 0 });
    expect(history.state["j3:sidebar:alpha"]).toEqual({ groups: ["/a"], current: "a1", top: 0 });

    // Empty function result keeps nothing: writes nothing and reads empty state.
    currentKey = "";
    wrapper.vm.sidebar.read();
    expect(wrapper.vm.sidebar.state.value).toEqual({ groups: [], current: null, top: 0 });
    wrapper.vm.sidebar.save({ groups: ["/ignored"], current: "ignored", top: 5 });
    expect(Object.keys(history.state).sort()).toEqual(["j3:sidebar:alpha", "j3:sidebar:beta", "router"]);
    expect(history.state["j3:sidebar:"]).toBeUndefined();

    // Switching back to alpha reads alpha's saved record again.
    currentKey = "alpha";
    wrapper.vm.sidebar.read();
    expect(wrapper.vm.sidebar.state.value).toEqual({ groups: ["/a"], current: "a1", top: 0 });
  } finally {
    wrapper.unmount();
  }

  // String calls are unchanged, including an explicit empty string which prefixes j3:sidebar:.
  const FixedEmpty = defineComponent({
    setup: () => ({ sidebar: useSidebarMemory("") }),
    render: () => h("nav"),
  });
  const fixed = mount(FixedEmpty);
  try {
    fixed.vm.sidebar.save({ groups: ["/fixed"], current: "f", top: 0 });
    expect(history.state["j3:sidebar:"]).toEqual({ groups: ["/fixed"], current: "f", top: 0 });
  } finally {
    fixed.unmount();
  }
});

it("preserves v5's string|null current contract in useSidebarMemory string-key reader (a21 Finding 8)", () => {
  history.replaceState({ "j3:sidebar:public": { groups: [], current: 37, top: 0 } }, "");
  const Reader = defineComponent({
    setup: () => ({ sidebar: useSidebarMemory("public") }),
    render: () => h("nav"),
  });
  const wrapper = mount(Reader);
  try {
    expect(wrapper.vm.sidebar.state.value).toEqual({ groups: [], current: null, top: 0 });
    const upper: string | undefined = wrapper.vm.sidebar.state.value.current?.toUpperCase();
    expect(upper).toBeUndefined();
  } finally {
    wrapper.unmount();
  }
});

it("matches v5's useScrollMemory restored flag for malformed persisted values (a21 Advisory 11)", () => {
  history.replaceState({ "j3:scroll:public": false }, "");
  const Reader = defineComponent({
    setup: () => ({ restore: useScrollMemory("public", useTemplateRef("area")) }),
    render: () => h("div", { ref: "area" }),
  });
  const wrapper = mount(Reader);
  try {
    expect(wrapper.vm.restore.restored.value).toBe(true);
    expect(wrapper.element.scrollTop).toBe(0);
  } finally {
    wrapper.unmount();
  }
});
