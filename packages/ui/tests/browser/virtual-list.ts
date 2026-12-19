import { createApp, h, ref } from "vue";
import UI, { J3VirtualList, type J3VirtualListRange } from "../../src/index";

type ListApi = { view: HTMLElement | null; scrollToIndex(index: number, align?: "start" | "center" | "end" | "nearest"): void };
declare global {
  interface Window {
    virtualLists: Record<string, ListApi | null>;
    virtualRanges: Record<string, J3VirtualListRange[]>;
  }
}

const target = document.body.appendChild(document.createElement("section"));
target.id = "virtual-lists";
const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i, label: "Row " + (i + 1) }));
const refs = { long: ref<ListApi | null>(null), short: ref<ListApi | null>(null), empty: ref<ListApi | null>(null) };
window.virtualRanges = { long: [], short: [], empty: [] };
window.virtualLists = new Proxy({}, { get: (_, key: string) => refs[key as keyof typeof refs]?.value ?? null });
const list = (id: keyof typeof refs, count: number, height: number) => h(J3VirtualList, {
  id, ref: refs[id], items: items(count), label: "List " + id, height, style: "width: 320px",
  onRange: (range: J3VirtualListRange) => window.virtualRanges[id].push(range),
});
createApp(() => [
  list("long", 10000, 260),
  list("short", 3, 120),
  list("empty", 0, 80),
  // No height prop: the default 240 px, also in a sized parent; a sized parent with height 100%; a flex column child.
  h(J3VirtualList, { id: "unsized", items: items(10000), label: "Unsized", style: "width: 320px" }),
  h("div", { style: "height: 300px; width: 320px" }, [
    h(J3VirtualList, { id: "parented", items: items(10000), label: "Parented", style: "height: 100%" }),
  ]),
  // A sized parent alone does not size the list: it keeps its default.
  h("div", { style: "height: 300px; width: 320px" }, [
    h(J3VirtualList, { id: "plain", items: items(10000), label: "Plain" }),
  ]),
  h("div", { style: "display: flex; flex-direction: column; height: 400px; width: 320px" }, [
    h("div", { style: "height: 40px" }, "Toolbar"),
    h(J3VirtualList, { id: "flexed", items: items(10000), label: "Flexed", style: "flex: 1; min-height: 0" }),
  ]),
  h("div", { style: "height: 2000px" }, "Page continues"),
]).use(UI).mount(target);
