import { createApp, h, ref } from "vue";
import UI, { J3ScrollArea } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "scroll-areas";
const rows = (n: number) => Array.from({ length: n }, (_, i) => h("div", { style: "height: 24px" }, "Row " + (i + 1)));
const box = (style: string, props: Record<string, unknown>, children: () => unknown) =>
  h(J3ScrollArea, { ...props, style }, children);
// Rows that arrive 300 ms after mount, like fetched content.
const late = ref(0);
setTimeout(() => (late.value = 200), 300);
createApp(() => [
  box("height: 300px; width: 320px", { id: "tall", label: "Orders" }, () => rows(60)),
  box("height: 120px; width: 320px", { id: "short", label: "Notes" }, () => rows(20)),
  box("height: 80px; width: 300px", { id: "wide", label: "Columns", horizontal: true },
    () => h("div", { style: "width: 900px; height: 40px" }, "Wide content")),
  box("height: 300px; width: 320px", { id: "fits", label: "Summary" }, () => rows(3)),
  box("height: 300px; width: 320px", { id: "long", label: "Log" }, () => rows(2000)),
  box("height: 200px; width: 320px", { id: "code-a", label: "Example code" }, () => rows(40)),
  box("height: 200px; width: 320px", { id: "code-b", label: "Example code" }, () => rows(40)),
  box("height: 200px; width: 320px", { id: "late", label: "Fetched" }, () => rows(late.value)),
  box("height: 200px; width: 300px", { id: "grid", label: "Grid", both: true },
    () => h("div", { style: "width: 900px; height: 900px" }, "Grid content")),
  h("div", { style: "height: 2000px" }, "Page continues"),
]).use(UI).mount(target);
