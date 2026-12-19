import { createApp, h, ref } from "vue";
import UI, { J3Tooltip } from "../../src/index";

// The trigger sits mid-page by default; the edge cases sit at the top, the left and inside a clipping card.
const copied = ref(false);
(window as unknown as { tooltipCopied: typeof copied }).tooltipCopied = copied;

const target = document.body.appendChild(document.createElement("section"));
target.id = "tooltips";
target.style.cssText = "padding: 300px 100px 1200px";
createApp(() => [
  h("p", [
    h(J3Tooltip, { id: "tip-reload", text: "Reload keeps the current layout" }, () => h("button", { id: "reload", type: "button" }, "Reload")),
    " ",
    h(J3Tooltip, { id: "tip-search", text: "Search", shortcut: "/" }, () => h("button", { id: "search", type: "button" }, "Find")),
    " ",
    h(J3Tooltip, { id: "tip-copy", text: copied.value ? "Copied" : "Copy token", open: copied.value }, () => h("button", { id: "copy", type: "button", onClick: () => (copied.value = true) }, "Copy")),
    " ",
    h(J3Tooltip, { id: "tip-long", text: "A long hint that wraps once it reaches the widest a tooltip may be, which is three hundred and twenty pixels less the margins of the viewport." }, () => h("button", { id: "long", type: "button" }, "Long")),
  ]),
  h("div", { id: "card", style: "overflow: hidden; width: 120px; height: 40px; border: 1px solid; padding: 8px" }, [
    h(J3Tooltip, { id: "tip-clipped", text: "Shown past the card" }, () => h("button", { id: "clipped", type: "button" }, "Inside")),
  ]),
  h("div", { style: "position: fixed; top: 4px; left: 4px" }, [
    h(J3Tooltip, { id: "tip-corner", text: "Placed below and inside the left edge" }, () => h("button", { id: "corner", type: "button" }, "Corner")),
  ]),
]).use(UI).mount(target);
