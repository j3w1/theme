import { createApp, h, reactive, vShow, withDirectives } from "vue";
import UI, { J3Panel, J3ScrollArea, J3SidebarNav } from "../../src/index";

// Two panes of the component the query names, whose content comes and goes, for scroll-memory-short.spec.mjs (#582).
const state = reactive({ rows: 60, wide: true, shown: true, mounted: true, keyed: true, order: ["a", "b"] });
(window as unknown as { shortPane: typeof state }).shortPane = state;
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "short";
const query = new URLSearchParams(location.search);
const kind = query.get("pane");
// both: the area also scrolls sideways, and its rows are wide or narrow.
const both = query.has("both");
const row = () => "height: 24px" + (both ? `; width: ${state.wide ? 900 : 300}px` : "");
const size = "height: 200px; width: 240px";
const rows = () => Array.from({ length: state.rows }, (_, i) => h("div", { key: i, style: row() }, "Row " + (i + 1)));
const pane = (id: string) => {
  const props = { key: id, id, scrollKey: state.keyed ? id : undefined };
  if (kind === "j3panel") return h(J3Panel, { ...props, title: id, height: "200px" }, rows);
  if (kind === "j3scrollarea") return h(J3ScrollArea, { ...props, both, label: id, style: size }, rows);
  return h(J3SidebarNav, { ...props, label: id, style: size, groups: [{ id: "pages", label: "Pages", items: Array.from({ length: state.rows }, (_, i) => "Page " + (i + 1)) }] });
};
createApp(() => (state.mounted ? state.order.map(id => withDirectives(pane(id), [[vShow, state.shown]])) : null)).use(UI).mount(target);
