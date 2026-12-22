import { createApp, h, reactive, vShow, withDirectives } from "vue";
import UI, { J3Panel, J3ScrollArea, J3SidebarNav } from "../../src/index";

// Panes whose content comes and goes, for scroll-memory-short.spec.mjs (#582).
const state = reactive({ rows: 60, before: 0, section: 0, shown: true, mounted: true, keyed: true, open: true, order: ["a", "b"] });
(window as unknown as { shortPane: typeof state }).shortPane = state;
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "short";
const content = () => [
  ...Array.from({ length: state.before + state.rows }, (_, i) => h("div", { key: i, style: "height: 24px" }, "Row " + (i + 1))),
  state.section ? h("section", { key: "section", style: `height: ${state.section}px` }, "Section") : null,
];
const size = "height: 200px; width: 240px";
createApp(() => [
  state.mounted ? [
    withDirectives(h(J3ScrollArea, { id: "area", scrollKey: state.keyed ? "area" : undefined, label: "Area", style: size }, content), [[vShow, state.shown]]),
    withDirectives(h(J3Panel, { id: "panel", scrollKey: state.keyed ? "panel" : undefined, title: "Panel", height: "200px" }, content), [[vShow, state.shown]]),
    withDirectives(h(J3SidebarNav, {
      id: "nav", scrollKey: state.keyed ? "nav" : undefined, label: "Nav", style: size, groups: [{ id: "pages", label: "Pages", items: Array.from({ length: state.rows }, (_, i) => "Page " + (i + 1)) }],
    }), [[vShow, state.shown]]),
  ] : null,
  h("details", { id: "details", open: state.open }, [h("summary", "Details"), h(J3Panel, { id: "inside", scrollKey: "inside", title: "Inside", height: "200px" }, content)]),
  h("div", { id: "order" }, state.order.map(name => h(J3Panel, { key: name, id: name, scrollKey: name, title: name, height: "200px" }, content))),
  h("div", { style: "height: 1600px" }, "Page continues"),
]).use(UI).mount(target);
