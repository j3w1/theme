import { createApp, h, KeepAlive, ref, watch } from "vue";
import UI, { J3ScrollArea } from "../../src/index";

// Cases for scroll memory across key changes, traversal, KeepAlive, reorders and
// tabs. Their state lives in sessionStorage, so a reload mounts the same areas.
const saved = <T>(name: string, initial: T) => {
  const value = ref<T>(JSON.parse(sessionStorage.getItem(name) ?? "null") ?? initial);
  watch(value, (next) => sessionStorage.setItem(name, JSON.stringify(next)), { deep: true });
  return value;
};
const doc = saved("doc", "doc-1");
const kept = ref(true);
const order = saved("order", ["x", "y"]);
const tab = ref<"one" | "two">("one");
(window as unknown as { memoryCases: unknown }).memoryCases = { doc, kept, order, tab };

const target = document.body.appendChild(document.createElement("section"));
target.id = "memory-cases";
const rows = (n: number) => Array.from({ length: n }, (_, i) => h("div", { style: "height: 24px" }, "Row " + (i + 1)));
const box = (id: string, props: Record<string, unknown>) =>
  h(J3ScrollArea, { id, key: id, style: "height: 200px; width: 320px", ...props }, () => rows(60));
createApp(() => [
  box("keyed", { scrollKey: doc.value }),
  box("nav", { label: "Nav" }),
  h(KeepAlive, null, [kept.value ? box("kept", { label: "Kept" }) : h("p", { key: "away" }, "Away")]),
  h("div", { id: "ordered" }, order.value.map((id) => box(id, { label: "Listed" }))),
  tab.value === "one" ? box("tab-one", { label: "Tab" }) : box("tab-two", { label: "Tab" }),
  h("div", { style: "height: 1600px" }, "Page continues"),
]).use(UI).mount(target);
