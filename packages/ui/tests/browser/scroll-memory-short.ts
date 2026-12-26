import { KeepAlive, createApp, h, reactive, vShow, withDirectives } from "vue";
import UI, { J3Panel, J3ScrollArea, J3SidebarNav } from "../../src/index";

// Two panes of the component the query names, whose content comes and goes, for scroll-memory-short.spec.mjs (#582).
// text: plain text straight in the panel; pane: false takes the scrolling element away and keeps the component.
const state = reactive({ rows: 60, text: false, pane: true, wide: true as boolean | number, shown: true, open: true, refreshing: false, mounted: true, keyed: true, keyA: "a", active: true, order: ["a", "b"] });
(window as unknown as { shortPane: typeof state }).shortPane = state;
// The mounted J3ScrollAreas, for their exposed methods.
const areas: Record<string, unknown> = {};
(window as unknown as { shortAreas: typeof areas }).shortAreas = areas;
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "short";
const query = new URLSearchParams(location.search);
const kind = query.get("pane");
// both: the area also scrolls sideways, and its rows are wide or narrow.
const both = query.has("both");
const horizontal = query.has("horizontal");
const wrap = query.has("wrap");
const details = query.has("details");
const flex = query.has("flex");
const groups = query.has("groups");
const toggle = query.has("toggle");
const keepAlive = query.has("keepalive");
const row = () => "height: 24px" + (both || horizontal ? `; width: ${typeof state.wide === "number" ? state.wide : state.wide ? 900 : 300}px` : "");
const size = flex ? "flex: 1; min-height: 0; width: 240px" : "height: 200px; width: 240px";
const rows = () => {
  if (wrap) return Array.from({ length: state.rows }, (_, i) => h("div", { key: i, style: "display: flex; flex-wrap: wrap" }, Array.from({ length: 3 }, (_, j) => h("span", { key: j, style: "flex: 0 0 78px; height: 24px" }, `${i + 1}.${j + 1}`))));
  if (!toggle) return Array.from({ length: state.rows }, (_, i) => h("div", { key: i, style: row() }, "Row " + (i + 1)));
  // Leading rows put the toggle button inside the viewport when scrolled to 500; collapsing drops the end below 500.
  const head = Array.from({ length: 22 }, (_, i) => h("div", { key: "h" + i, style: row() }, "Head " + (i + 1)));
  const tail = Array.from({ length: state.rows }, (_, i) => h("div", { key: i, style: row() }, "Row " + (i + 1)));
  return [
    ...head,
    h("button", { key: "toggle", type: "button", class: "collapse-toggle", style: "height: 24px", onClick: () => { state.rows = state.rows > 4 ? 4 : 40; } }, "Toggle"),
    ...tail,
  ];
};
const pane = (id: string) => {
  const scrollKey = state.keyed ? (id === "a" ? state.keyA : id) : undefined;
  const props = { key: id, id, scrollKey, refreshing: state.refreshing };
  if (kind === "j3panel") return h(J3Panel, { ...props, title: id, height: state.pane ? "200px" : undefined, style: state.text ? "white-space: pre" : undefined }, state.text ? () => Array.from({ length: state.rows }, (_, i) => "Line " + (i + 1)).join("\n") : rows);
  if (kind === "j3scrollarea") return h(J3ScrollArea, { ...props, ref: (area: unknown) => { areas[id] = area; }, both, horizontal, restore: state.pane, label: id, style: size }, rows);
  const navGroups = groups
    ? [
        { id: "pages", label: "Pages", items: Array.from({ length: 18 }, (_, i) => "Page " + (i + 1)) },
        { id: "more", label: "More", items: Array.from({ length: state.rows }, (_, i) => "More " + (i + 1)) },
      ]
    : [{ id: "pages", label: "Pages", items: Array.from({ length: state.rows }, (_, i) => "Page " + (i + 1)) }];
  return h(J3SidebarNav, { ...props, label: id, style: size, groups: navGroups });
};
createApp(() => {
  if (keepAlive) return h(KeepAlive, null, { default: () => (state.active ? pane("a") : h("div", { key: "other" }, "Other")) });
  const body = state.mounted
    ? state.order.map(id => {
        const node = withDirectives(pane(id), [[vShow, state.shown]]);
        return flex ? h("div", { key: id, style: "display: flex; flex-direction: column; height: 200px" }, [node]) : node;
      })
    : null;
  return details ? h("details", { open: state.open }, [h("summary", "Pane"), body]) : body;
}).use(UI).mount(target);
