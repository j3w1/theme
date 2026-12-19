import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount, type VueWrapper } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3VirtualList } from "../src/index";
import { VIRTUAL, indexOffset, itemKeyOf, itemText, overscanRows, rowHeight, virtualWindow } from "../src/metadata/virtual-list";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  vi.restoreAllMocks();
});

const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "r" + i, label: "Row " + (i + 1) }));

type ListApi = { view: HTMLElement | null; measure(): void; scrollToIndex(index: number, align?: string): void };

/** happy-dom has no layout: give the viewport a measured height and a scroll range for the rows. */
function sized(wrapper: VueWrapper, height: number, total: number) {
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  const define = (name: string, value: number) => Object.defineProperty(view, name, { value, configurable: true });
  define("clientHeight", height);
  define("scrollHeight", total);
  define("clientWidth", 320);
  define("scrollWidth", 320);
  let top = 0;
  Object.defineProperty(view, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value: number) => { top = Math.min(Math.max(0, value), Math.max(0, total - height)); },
  });
  (wrapper.vm as unknown as ListApi).measure();
  return view;
}

const drawn = (wrapper: VueWrapper) =>
  wrapper.findAll('[role="listitem"]').map(row => Number(row.attributes("aria-posinset")) - 1);

it("computes the window with the overscan clamped at both ends", () => {
  const base = { count: 1000, itemHeight: 26, overscan: 4, viewport: 260 };
  expect(virtualWindow({ ...base, offset: 0 })).toEqual({ start: 0, end: 14 });
  expect(virtualWindow({ ...base, offset: 26 * 2 })).toEqual({ start: 0, end: 16 });
  expect(virtualWindow({ ...base, offset: 26 * 100 })).toEqual({ start: 96, end: 114 });
  expect(virtualWindow({ ...base, offset: 26 * 100 + 13 })).toEqual({ start: 96, end: 115 });
  expect(virtualWindow({ ...base, offset: 26 * 990 })).toEqual({ start: 986, end: 1000 });
  // A stale offset past the end (the list just shrank) clamps to the last window, never an empty range.
  expect(virtualWindow({ ...base, offset: 26 * 5000 })).toEqual({ start: 986, end: 1000 });
  expect(virtualWindow({ ...base, offset: -50 })).toEqual({ start: 0, end: 14 });
  expect(virtualWindow({ ...base, count: 3, offset: 0 })).toEqual({ start: 0, end: 3 });
  expect(virtualWindow({ ...base, count: 0, offset: 0 })).toEqual({ start: 0, end: 0 });
  expect(virtualWindow({ ...base, overscan: 0, offset: 26 * 10 })).toEqual({ start: 10, end: 20 });
  expect(rowHeight(0)).toBe(VIRTUAL.itemHeight);
  expect(rowHeight(Number.NaN)).toBe(VIRTUAL.itemHeight);
  expect(rowHeight(32)).toBe(32);
  expect(overscanRows(-1)).toBe(VIRTUAL.overscan);
  expect(overscanRows(2.7)).toBe(2);
});

it("aligns and clamps scroll offsets for an index", () => {
  const input = { count: 100, itemHeight: 26, offset: 0, viewport: 260 };
  const max = 100 * 26 - 260;
  expect(indexOffset(10, "start", input)).toBe(260);
  expect(indexOffset(10, "end", input)).toBe(26);
  expect(indexOffset(10, "center", input)).toBe(260 - 117);
  expect(indexOffset(5, "nearest", input)).toBe(0);
  expect(indexOffset(20, "nearest", input)).toBe(20 * 26 + 26 - 260);
  expect(indexOffset(3, "nearest", { ...input, offset: 500 })).toBe(78);
  expect(indexOffset(-5, "start", input)).toBe(0);
  expect(indexOffset(5000, "start", input)).toBe(max);
  expect(indexOffset(99, "start", input)).toBe(max);
  expect(indexOffset(Number.NaN, "start", input)).toBe(0);
  expect(indexOffset(3, "start", { ...input, count: 0 })).toBe(0);
});

it("keys rows by itemKey, then id, then index, and labels them as text", () => {
  expect(itemKeyOf({ id: 7 }, 0)).toBe(7);
  expect(itemKeyOf({ id: "a" }, 0)).toBe("a");
  expect(itemKeyOf({ name: "x" }, 3)).toBe(3);
  expect(itemKeyOf("x", 4)).toBe(4);
  expect(itemKeyOf({ id: 7 }, 0, (_item, index) => "k" + index)).toBe("k0");
  expect(itemText("Plain")).toBe("Plain");
  expect(itemText(42)).toBe("42");
  expect(itemText({ label: "Named" })).toBe("Named");
});

it("draws only the window inside a labelled scroll area, each row placed and numbered in the whole list", async () => {
  const wrapper = mount(J3VirtualList, { props: { items: many(10000), label: "Orders", height: 260 }, attachTo: document.body });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3VirtualList");
  expect(wrapper.attributes("style")).toContain("height: 260px");
  const area = wrapper.get('[data-j3-cmp="J3ScrollArea"]');
  expect(area.get(".j3-scroll-area-viewport").attributes("role")).toBe("region");
  expect(area.get(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Orders");
  const list = wrapper.get('[role="list"]');
  expect(list.attributes("style")).toContain(`height: ${10000 * 26}px`);
  expect(list.classes()).toContain("j3-virtual-list-rows--zebra");
  sized(wrapper, 260, 10000 * 26);
  await nextTick();
  expect(drawn(wrapper)).toEqual(Array.from({ length: 14 }, (_, i) => i));
  const rows = wrapper.findAll('[role="listitem"]');
  for (const row of rows) {
    const index = Number(row.attributes("aria-posinset")) - 1;
    expect(row.attributes("aria-setsize")).toBe("10000");
    expect(row.attributes("style")).toContain(`top: ${index * 26}px`);
    expect(row.attributes("style")).toContain("height: 26px");
    expect(row.text()).toBe("Row " + (index + 1));
    expect(row.classes().includes("j3-virtual-list-row--even")).toBe(index % 2 === 1);
  }
  wrapper.unmount();
});

it("moves the window with the scroll offset and reports each new range once", async () => {
  const wrapper = mount(J3VirtualList, { props: { items: many(1000), height: 260 }, attachTo: document.body });
  const view = sized(wrapper, 260, 1000 * 26);
  await nextTick();
  expect(wrapper.emitted("range")!.at(-1)).toEqual([{ start: 0, end: 14 }]);
  view.scrollTop = 26 * 100;
  view.dispatchEvent(new Event("scroll"));
  await nextTick();
  expect(drawn(wrapper)[0]).toBe(96);
  expect(drawn(wrapper).at(-1)).toBe(113);
  expect(wrapper.emitted("range")!.at(-1)).toEqual([{ start: 96, end: 114 }]);
  const count = wrapper.emitted("range")!.length;
  view.dispatchEvent(new Event("scroll"));
  await nextTick();
  expect(wrapper.emitted("range")).toHaveLength(count);
  await wrapper.setProps({ overscan: 0 });
  expect(wrapper.emitted("range")!.at(-1)).toEqual([{ start: 100, end: 110 }]);
  wrapper.unmount();
});

it("scrollToIndex clamps to the list and aligns the row", async () => {
  const wrapper = mount(J3VirtualList, { props: { items: many(500), height: 260 }, attachTo: document.body });
  const view = sized(wrapper, 260, 500 * 26);
  const api = wrapper.vm as unknown as ListApi;
  expect(api.view).toBe(view);
  api.scrollToIndex(499);
  expect(view.scrollTop).toBe(500 * 26 - 260);
  await nextTick();
  expect(drawn(wrapper)).toContain(499);
  api.scrollToIndex(1_000_000);
  expect(view.scrollTop).toBe(500 * 26 - 260);
  api.scrollToIndex(-3);
  expect(view.scrollTop).toBe(0);
  api.scrollToIndex(50, "center");
  expect(view.scrollTop).toBe(50 * 26 - 117);
  api.scrollToIndex(50, "end");
  expect(view.scrollTop).toBe(51 * 26 - 260);
  await nextTick();
  expect(drawn(wrapper)).toContain(50);
  wrapper.unmount();
});

it("separates fewer than six rows with hairlines and none after the last", () => {
  const wrapper = mount(J3VirtualList, { props: { items: ["One", "Two", "Three"] } });
  expect(wrapper.get('[role="list"]').classes()).toContain("j3-virtual-list-rows--lined");
  const rows = wrapper.findAll('[role="listitem"]');
  expect(rows.map(row => row.text())).toEqual(["One", "Two", "Three"]);
  expect(rows.map(row => row.classes().includes("j3-virtual-list-row--last"))).toEqual([false, false, true]);
  wrapper.unmount();
});

it("passes each item and its index to the item slot and keys rows by itemKey", () => {
  const wrapper = mount(J3VirtualList, {
    props: { items: ["a", "b"], itemKey: (item: unknown) => String(item) },
    slots: { item: ({ item, index }: { item: unknown; index: number }) => h("b", `${index}:${String(item)}`) },
  });
  expect(wrapper.findAll('[role="listitem"] b').map(node => node.text())).toEqual(["0:a", "1:b"]);
  wrapper.unmount();
});

it("shows the empty state without an empty list role", async () => {
  const wrapper = mount(J3VirtualList, { props: { items: [], label: "Orders" } });
  expect(wrapper.find('[role="list"]').exists()).toBe(false);
  expect(wrapper.find('[role="listitem"]').exists()).toBe(false);
  expect(wrapper.get(".j3-virtual-list-empty").text()).toBe(VIRTUAL.empty);
  expect(wrapper.emitted("range")).toEqual([[{ start: 0, end: 0 }]]);
  const api = wrapper.vm as unknown as ListApi;
  expect(() => api.scrollToIndex(3)).not.toThrow();
  wrapper.unmount();
  const custom = mount(J3VirtualList, { props: { items: [] }, slots: { empty: () => "Nothing yet" } });
  expect(custom.get(".j3-virtual-list-empty").text()).toBe("Nothing yet");
  await custom.setProps({ items: ["Now one"] });
  expect(custom.find(".j3-virtual-list-empty").exists()).toBe(false);
  expect(custom.get('[role="listitem"]').text()).toBe("Now one");
  custom.unmount();
});

it("follows the provider selection scope and its own override", () => {
  const wrapper = mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3VirtualList, { items: ["x"] }) } });
  expect(wrapper.get('[data-j3-cmp="J3VirtualList"]').attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.get('[data-j3-cmp="J3ScrollArea"]').attributes("data-j3-selectable")).toBe("false");
  wrapper.unmount();
  const own = mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3VirtualList, { items: ["x"], selectable: "all" }) } });
  expect(own.get('[data-j3-cmp="J3VirtualList"]').attributes("data-j3-selectable")).toBe("all");
  expect(own.get('[data-j3-cmp="J3ScrollArea"]').attributes("data-j3-selectable")).toBe("all");
  own.unmount();
  const plain = mount(J3VirtualList, { props: { items: ["x"] } });
  expect(plain.attributes("data-j3-selectable")).toBe("true");
  plain.unmount();
});

it("renders on the server without browser access and hydrates without mismatches", async () => {
  const tree = () => h(J3VirtualList, { items: many(10000), label: "Log", height: 130 });
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain('role="list"');
  expect(html).toContain('aria-setsize="10000"');
  expect((html.match(/role="listitem"/g) ?? []).length).toBe(5 + VIRTUAL.overscan);
  const empty = await renderToString(createSSRApp(() => h(J3VirtualList, { items: [] })).use(UI));
  expect(empty).not.toContain('role="list"');
  expect(empty).toContain(VIRTUAL.empty);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => String(args[0]));
  expect(messages.filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  client.unmount();
  host.remove();
});

it("renders the server window from the default viewport when no height is given", async () => {
  const html = await renderToString(createSSRApp(() => h(J3VirtualList, { items: many(1000) })).use(UI));
  expect((html.match(/role="listitem"/g) ?? []).length).toBe(Math.ceil(VIRTUAL.viewport / VIRTUAL.itemHeight) + VIRTUAL.overscan);
});

it("gives the list its default height in CSS from the same constant the window assumes", () => {
  const css = readFileSync(path.join(pkgRoot, "src/styles/index.css"), "utf8");
  const rule = css.match(/\.j3-virtual-list \{([^}]*)\}/)?.[1] ?? "";
  expect(rule.match(/(?:^|;)\s*height:\s*([\d.]+)px/)?.[1]).toBe(String(VIRTUAL.viewport));
});
