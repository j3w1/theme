import { createApp, h, KeepAlive, ref, watch } from "vue";
import UI, { J3Panel, J3ScrollArea } from "../../src/index";

// Cases for scroll memory across key changes, traversal, KeepAlive, reorders,
// tabs and views. Saved state lives in sessionStorage, so a reload mounts the same
// areas; the early areas and the view are not saved, like ordinary app state.
const saved = <T>(name: string, initial: T) => {
  const value = ref<T>(JSON.parse(sessionStorage.getItem(name) ?? "null") ?? initial);
  watch(value, (next) => sessionStorage.setItem(name, JSON.stringify(next)), { deep: true });
  return value;
};
const doc = saved("doc", "doc-1");
const kept = ref(true);
const order = saved("order", ["x", "y"]);
const tab = ref<"one" | "two">("one");
const early = ref(false);
const view = ref<"one" | "two">("one");
// scrollKeys rendered by index, so a list change moves keys between areas in one update.
const slots = saved("slots", ["a", "b", "c"]);
const twin = ref(true);
(window as unknown as { memoryCases: unknown }).memoryCases = { doc, kept, order, tab, early, view, slots, twin };

const target = document.body.appendChild(document.createElement("section"));
target.id = "memory-cases";
const rows = (n: number) => Array.from({ length: n }, (_, i) => h("div", { style: "height: 24px" }, "Row " + (i + 1)));
const box = (id: string, props: Record<string, unknown>) =>
  h(J3ScrollArea, { id, key: id, style: "height: 200px; width: 320px", ...props }, () => rows(60));
createApp(() => [
  box("keyed", { scrollKey: doc.value }),
  box("nav", { label: "Nav", scrollKey: "nav" }),
  h(KeepAlive, null, [kept.value ? box("kept", { label: "Kept", scrollKey: "kept" }) : h("p", { key: "away" }, "Away")]),
  h("div", { id: "ordered" }, order.value.map((id) => box(id, { label: "Listed", scrollKey: id }))),
  tab.value === "one" ? box("tab-one", { label: "Tab", scrollKey: "tab-one" }) : box("tab-two", { label: "Tab", scrollKey: "tab-two" }),
  // Same-label areas, labelled only and keyed, with an early one shown before them.
  h("div", { id: "labelled" }, [
    early.value ? box("code-early", { label: "Code" }) : null,
    box("code-a", { label: "Code" }),
    box("code-b", { label: "Code" }),
  ]),
  h("div", { id: "keyed-list" }, [
    early.value ? box("key-early", { label: "Code", scrollKey: "key-early" }) : null,
    box("key-a", { label: "Code", scrollKey: "key-a" }),
    box("key-b", { label: "Code", scrollKey: "key-b" }),
  ]),
  // Two views of one document; the app renders the next view before it pushes.
  view.value === "one" ? box("view-one", { label: "Doc", scrollKey: "doc-view" }) : box("view-two", { label: "Doc", scrollKey: "doc-view" }),
  h("div", { id: "slots" }, slots.value.map((key, index) =>
    h(J3ScrollArea, { key: index, id: "slot" + index, scrollKey: key, style: "height: 200px; width: 320px" }, () => rows(60)))),
  // Two areas with one scrollKey; the first can be removed.
  twin.value ? box("twin-first", { scrollKey: "twin" }) : null,
  box("twin-later", { scrollKey: "twin" }),
  h(J3Panel, { id: "panel", title: "Panel", height: "200px", scrollKey: "panel" }, () => rows(60)),
  h("div", { style: "height: 1600px" }, "Page continues"),
]).use(UI).mount(target);
