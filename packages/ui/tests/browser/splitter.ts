import { createApp, h, ref } from "vue";
import UI, { J3Splitter } from "../../src/index";

// Three splitters at v1.38's own sizes: the docs page example (734 px wide at 38 %, limits 10 and 80), a stacked one and
// one with the defaults. Each is bound with v-model, and every value it emits is logged for the checks.
const values: number[] = [];
(window as unknown as { splitterValues: number[] }).splitterValues = values;
const bound = (id: string, start: number, props: Record<string, unknown> = {}) => {
  const value = ref(start);
  return () => h(J3Splitter, {
    id, ...props, modelValue: value.value,
    "onUpdate:modelValue": (next: number) => { values.push(next); value.value = next; },
  }, { first: () => "Orders", second: () => "18 labels · Dispatch today" });
};
const example = bound("split-example", 38, { min: 10, max: 80 });
const stacked = bound("split-stack", 45, { min: 25, max: 70, label: "Resize order list", stack: true });
const plain = bound("split-plain", 42);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "splitters";
createApp(() => [
  h("button", { id: "before", type: "button" }, "Before"),
  h("div", { id: "box-example", style: "width: 734px; max-width: 100%" }, [example()]),
  h("div", { id: "box-stack", style: "margin-top: 16px" }, [stacked()]),
  h("div", { id: "box-plain", style: "margin-top: 16px" }, [plain()]),
  h("button", { id: "after", type: "button" }, "After"),
]).use(UI).mount(target);
