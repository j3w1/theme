import { createApp, h } from "vue";
import UI, { J3Chart, J3Code, J3FileInput, J3Provider, J3ScrollArea } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "held-focus";
const code = 'const labels = ["North dock", "South dock", "Packing table"]';

createApp(() => h(J3Provider, null, () => [
  h(J3ScrollArea, { id: "area", label: "Orders", style: "height: 200px; width: 320px" }, () => Array.from({ length: 40 }, (_, row) => h("div", { style: "height: 24px" }, `Row ${row + 1}`))),
  h("div", { id: "chart", style: "width: 220px" }, [
    h(J3Chart, { label: "Orders", type: "bar", height: 130, items: Array.from({ length: 24 }, (_, row) => ({ label: `Warehouse ${row + 1}`, value: row })) }),
  ]),
  h("div", { id: "code", style: "width: 900px" }, [
    h(J3Code, { label: "Labels", tabs: [{ label: "labels.ts", lang: "ts", text: code }, { label: "again.ts", lang: "ts", text: code }] }),
  ]),
  h("div", { id: "file", style: "width: 260px" }, [
    h(J3FileInput, { label: "Attachment", modelValue: [new File(["x"], "Settlement pack for the north dock, second revision.pdf")] }),
  ]),
])).use(UI).mount(host);
