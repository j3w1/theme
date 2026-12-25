import "../../../../fonts/fonts.css";
import { createSSRApp, h, provide, type VNodeChild } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DatePicker, J3Menu, J3Multiselect, J3Popover, J3Provider, J3Select, J3TimePicker } from "../../src/index";

// Every component that draws its panel through J3Popover, open in the docs' specimen mode (A357), and one closed.
const box = (id: string, child: VNodeChild) => h("div", { id, style: "margin-bottom: 16px" }, [child]);
const App = {
  setup() {
    provide("j3-specimen", true);
    return () => h(J3Provider, null, () => [
      box("in-popover", h(J3Popover, { label: "Filters", open: true }, () => "Last checked at 14:00")),
      box("in-menu", h(J3Menu, { label: "File", items: ["Rename", "Copy", "Move", "Share", "Delete"].map(label => ({ label })), open: true })),
      box("in-select", h(J3Select, { label: "Workspace", options: Array.from({ length: 14 }, (_, i) => `${i + 1}: editor`), modelValue: "14: editor", open: true })),
      box("in-multiselect", h(J3Multiselect, { label: "Topics", options: ["Releases", "Components", "Icons", "Tokens", "Guides"], modelValue: ["Guides"], open: true })),
      box("in-date", h(J3DatePicker, { label: "Release date", modelValue: "2026-12-12" })),
      box("in-window", h(J3DatePicker, { label: "Release window", modelValue: "2026-12-10", time: "08:30" })),
      box("in-time", h(J3TimePicker, { label: "End time", modelValue: "14:30" })),
      box("wide-popover", h(J3Popover, { label: "Notes", open: true }, () => "A sentence that is wider than a phone's column when its letters are twice as large.")),
      box("in-closed", h(J3Popover, { label: "Filters" }, () => "Hidden")),
    ]);
  },
};

document.getElementById("app")?.setAttribute("hidden", "");
const before = document.body.appendChild(document.createElement("button"));
before.id = "before";
const host = document.body.appendChild(document.createElement("section"));
host.id = "popover-specimen";
host.style.cssText = "padding: 24px";
host.innerHTML = await renderToString(createSSRApp(App).use(UI));
(window as unknown as { hydrateSpecimen: () => void }).hydrateSpecimen = () => { createSSRApp(App).use(UI).mount(host); };
