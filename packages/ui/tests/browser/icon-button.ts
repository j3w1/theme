import { createApp, h, reactive } from "vue";
import UI, { J3Cluster, J3IconButton } from "../../src/index";

// J3IconButton in v1.38's own contexts (the j3iconbutton page): the States specimens stand alone (tertiary at rest,
// secondary busy, tertiary disabled), the Toggle example is a standalone tertiary with aria-pressed, and the Example
// is a cluster with 8 px gaps (tertiary, secondary, a tertiary toggle, tertiary busy, tertiary disabled), so each of
// those is in a row. The parity description's refresh glyph is not in the kit's set; the reset icon stands in here.
const state = reactive({ pinned: true, rowPinned: false, clicks: {} as Record<string, number> });
(window as unknown as { iconButtonState: typeof state }).iconButtonState = state;
const count = (id: string) => () => { state.clicks[id] = (state.clicks[id] ?? 0) + 1; };

const target = document.body.appendChild(document.createElement("section"));
target.id = "icon-buttons";
target.style.cssText = "display: grid; gap: 24px; justify-items: start; padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h("button", { id: "before", type: "button" }, "Before"),
  h(J3IconButton, { id: "alone", label: "Refresh", icon: "reset", onClick: count("alone") }),
  h(J3IconButton, { id: "alone-busy", label: "Refresh", icon: "reset", variant: "secondary", loading: true, onClick: count("alone-busy") }),
  h(J3IconButton, { id: "alone-disabled", label: "Refresh", icon: "reset", disabled: true, onClick: count("alone-disabled") }),
  h(J3IconButton, { id: "toggle", label: "Pin window", icon: "pin", "aria-pressed": String(state.pinned), onClick: () => { state.pinned = !state.pinned; } }),
  h(J3Cluster, { gap: 8, id: "row" }, () => [
    h(J3IconButton, { id: "row-refresh", label: "Refresh", icon: "reset", onClick: count("row-refresh") }),
    h(J3IconButton, { id: "row-copy", label: "Copy link", icon: "copy", variant: "secondary", onClick: count("row-copy") }),
    h(J3IconButton, { id: "row-pin", label: "Pin panel", icon: "pin", "aria-pressed": String(state.rowPinned), onClick: () => { state.rowPinned = !state.rowPinned; } }),
    h(J3IconButton, { id: "row-busy", label: "Saving", icon: "save", loading: true, onClick: count("row-busy") }),
    h(J3IconButton, { id: "row-disabled", label: "Unavailable", icon: "plus", disabled: true, onClick: count("row-disabled") }),
  ]),
  h("button", { id: "after", type: "button" }, "After"),
]).use(UI).mount(target);
