import { createApp, h } from "vue";
import UI, { J3Button, J3Popover, J3Provider } from "../../src/index";

// The popovers sit near the top of a tall page; the edge cases are fixed to the bottom and the right edges.
const done = ({ close }: { close: () => void }) => [
  h("p", { style: "margin: 0 0 8px" }, "Carton 4 of 6 shipped on 12 March."),
  h(J3Button, { id: "done", onClick: close }, () => "Done"),
];
const lines = () => Array.from({ length: 80 }, (_, index) => h("p", { style: "margin: 0" }, `Line ${index + 1}`));

const target = document.body.appendChild(document.createElement("section"));
target.id = "popovers";
target.style.cssText = "margin: 0; padding: 120px 20px 3000px";
document.body.style.margin = "0";
// The shared harness row is wider than a phone, which would widen the mobile layout viewport the sheet spans.
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px" }, [
    h(J3Popover, { id: "look", label: "Shipment" }, { default: done }),
    h(J3Popover, { id: "frameless", label: "Filters" }, {
      trigger: ({ toggle, open }: { toggle: () => void; open: boolean }) =>
        h(J3Button, { id: "frameless-trigger", variant: "tertiary", "aria-expanded": String(open), onClick: toggle }, () => "Filters"),
      default: () => h("button", { type: "button", id: "unpaid" }, "Only unpaid"),
    }),
    h(J3Popover, { id: "long", label: "Log" }, { default: lines }),
  ]),
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px" }, [
    h(J3Popover, { id: "outer", label: "Outer" }, {
      default: () => [
        h("p", { id: "outer-text", style: "margin: 0 0 8px" }, "Outer content"),
        h(J3Popover, { id: "inner", label: "Inner" }, { default: () => h("button", { type: "button", id: "inner-action" }, "Inner action") }),
      ],
    }),
    h(J3Provider, { motion: "reduce" }, () => h(J3Popover, { id: "calm", label: "Calm" }, { default: () => h("p", "No rise here") })),
    h("input", { id: "elsewhere", "aria-label": "Elsewhere" }),
  ]),
  h("div", { style: "position: fixed; bottom: 4px; left: 20px" }, [
    h(J3Popover, { id: "bottom", label: "Bottom" }, { default: () => h("p", { style: "margin: 0; height: 120px" }, "Opens above") }),
  ]),
  h("div", { style: "position: fixed; top: 60px; right: 4px" }, [
    h(J3Popover, { id: "right", label: "Right" }, { default: () => h("p", { style: "margin: 0; width: 200px" }, "Shifted inside the right edge") }),
  ]),
]).use(UI).mount(target);
