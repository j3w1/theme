// A saved scroll place outlives a pane that is too short to reach it (#582, A196), in every component that shares the memory.
import { mount } from "@vue/test-utils";
import { h, nextTick, type Component } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { J3Panel, J3ScrollArea, J3SidebarNav } from "../src/index";

const observers = new Set<{ run: () => void }>();
class Observer {
  constructor(private callback: ResizeObserverCallback) {}
  run = () => this.callback([], this as unknown as ResizeObserver);
  observe() { observers.add(this); }
  unobserve() {}
  disconnect() { observers.delete(this); }
}

/** One document with real entry keys: go() moves like Back and Forward. */
function installNavigation() {
  const entries = [{ key: "a", state: null as unknown }];
  let index = 0;
  const nav = Object.assign(new EventTarget(), { currentEntry: { key: "a" } });
  vi.stubGlobal("navigation", nav);
  vi.spyOn(history, "state", "get").mockImplementation(() => entries[index].state);
  vi.spyOn(history, "replaceState").mockImplementation((state: unknown) => { entries[index].state = structuredClone(state); });
  const enter = (next: number, navigationType: string) => {
    const from = nav.currentEntry;
    index = next;
    nav.currentEntry = { key: entries[index].key };
    nav.dispatchEvent(Object.assign(new Event("currententrychange"), { from, navigationType }));
  };
  return {
    push(key: string) { entries.splice(index + 1, Infinity, { key, state: null }); enter(index + 1, "push"); },
    async go(delta: number) {
      enter(index + delta, "traverse");
      window.dispatchEvent(new PopStateEvent("popstate"));
      await nextTick();
      await nextTick();
    },
  };
}

/** Gives every pane one shared, changeable content height, and clamps like a browser. */
let content = 0;
const VIEW = 100;
beforeEach(() => {
  content = 1000;
  observers.clear();
  vi.stubGlobal("ResizeObserver", Observer);
  const tops = new WeakMap<Element, number>();
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(VIEW);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => content);
  vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockImplementation(function (this: Element) { return Math.min(tops.get(this) ?? 0, content - VIEW); });
  vi.spyOn(HTMLElement.prototype, "scrollTop", "set").mockImplementation(function (this: Element, top: number) { tops.set(this, Math.max(0, Math.min(top, content - VIEW))); });
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const groups = [{ id: "g", label: "Group", items: [{ label: "One", value: "one" }] }];
const cases: [string, Component, Record<string, unknown>, string][] = [
  ["J3ScrollArea", J3ScrollArea, {}, ".j3-scroll-area-viewport"],
  ["J3Panel", J3Panel, { title: "Panel", height: 100 }, ".j3-panel-body"],
  ["J3SidebarNav", J3SidebarNav, { groups }, "nav"],
];

it.each(cases)("%s keeps the saved place while it is too short, and shows it when it grows", async (name, component, props, selector) => {
  const page = installNavigation();
  const open = async () => {
    const view = mount(component as never, { props: { ...props, scrollKey: `short/${name}` } as never, slots: name === "J3SidebarNav" ? {} : { default: () => h("p", "Text") }, attachTo: document.body });
    await nextTick();
    await nextTick();
    const root = view.element as HTMLElement;
    const el = [root, ...root.querySelectorAll<HTMLElement>("*")].find(node => node.matches(selector))!;
    const scroll = (top: number) => { el.scrollTop = top; el.dispatchEvent(new Event("scroll")); };
    const grow = async (height: number) => { content = height; el.dispatchEvent(new Event("scroll")); for (const observer of [...observers]) observer.run(); await nextTick(); };
    return { view, el, scroll, grow };
  };
  const first = await open();
  first.scroll(500);
  first.view.unmount();

  // Too short on return: it shows what it can, across Forward and Back, a press, and closing.
  content = 180;
  const short = await open();
  expect(short.el.scrollTop).toBe(80);
  short.el.dispatchEvent(new Event("scroll"));
  page.push("b");
  await nextTick();
  short.scroll(20);
  await page.go(-1);
  expect(short.el.scrollTop).toBe(80);
  short.el.dispatchEvent(new Event("pointerdown"));
  short.view.unmount();

  // Long after it opened, the content arrives.
  const late = await open();
  expect(late.el.scrollTop).toBe(80);
  await new Promise(resolve => setTimeout(resolve, 1600));
  await late.grow(1000);
  expect(late.el.scrollTop).toBe(500);

  // Content that shrinks under the reader is not the reader's scroll.
  await late.grow(180);
  expect(late.el.scrollTop).toBe(80);
  late.view.unmount();
  content = 1000;
  const again = await open();
  expect(again.el.scrollTop).toBe(500);
  again.view.unmount();

  // The reader's own scroll replaces it.
  content = 180;
  const moved = await open();
  moved.scroll(30);
  await moved.grow(1000);
  expect(moved.el.scrollTop).toBe(30);
  moved.view.unmount();
  const last = await open();
  expect(last.el.scrollTop).toBe(30);
  last.view.unmount();
});
