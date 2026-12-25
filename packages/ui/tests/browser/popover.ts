import { createApp, h } from "vue";
import UI, { J3Button, J3Popover, J3Provider, J3Tooltip } from "../../src/index";

// The popovers sit near the top of a tall page; the edge cases are fixed to the bottom and the right edges.
const done = ({ close }: { close: () => void }) => [
  h("p", { style: "margin: 0 0 8px" }, "Carton 4 of 6 shipped on 12 March."),
  h(J3Button, { id: "done", onClick: close }, () => "Done"),
];
const lines = () => Array.from({ length: 80 }, (_, index) => h("p", { style: "margin: 0" }, `Line ${index + 1}`));

// Every update:open the tracked popovers emit, in order, so tests can count them.
const emits: [string, boolean][] = [];
(window as unknown as { popoverEmits: typeof emits }).popoverEmits = emits;
const tracked = (id: string) => ({ id, "onUpdate:open": (value: boolean) => emits.push([id, value]) });

// A switchable pointer: null follows the browser; true or false forces (pointer: coarse), as when a tablet's
// keyboard cover is attached or removed while a popover is open.
const switchable = window as unknown as { forceCoarse: boolean | null };
switchable.forceCoarse = null;
const nativeMatch = window.matchMedia.bind(window);
window.matchMedia = ((query: string) => query === "(pointer: coarse)" && switchable.forceCoarse !== null
  ? { matches: switchable.forceCoarse, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList
  : nativeMatch(query)) as typeof window.matchMedia;

// A scroll box inside a shadow root, with the popover slotted into it from the light DOM. Its scroll events stay
// inside the shadow tree.
customElements.define("j3-shadow-box", class extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = '<div id="inner" style="height: 120px; width: 260px; overflow: auto; border: 1px solid"><div style="height: 30px"></div><slot></slot><div style="height: 600px"></div></div>';
  }
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "popovers";
target.style.cssText = "margin: 0; padding: 120px 20px 3000px";
document.body.style.margin = "0";
// The shared harness row is wider than a phone, which would widen the mobile layout viewport the sheet spans.
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px" }, [
    h(J3Popover, { ...tracked("look"), label: "Shipment" }, { default: done }),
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
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px" }, [
    // A trigger with a field first and its toggle second: the toggle must close what it opened.
    h(J3Popover, { id: "multi", label: "Search" }, {
      trigger: ({ toggle, open }: { toggle: () => void; open: boolean }) => h("span", { style: "display: inline-flex; gap: 4px" }, [
        h("input", { id: "multi-query", "aria-label": "Query" }),
        h(J3Button, { id: "multi-toggle", "aria-expanded": String(open), onClick: toggle }, () => "Options"),
      ]),
      default: () => h("button", { type: "button", id: "multi-option" }, "Exact match"),
    }),
    // A trigger with no control at all anchors to its own text.
    h(J3Popover, { id: "words", label: "About" }, {
      trigger: ({ toggle }: { toggle: () => void }) => h("span", { id: "words-trigger", onClick: toggle }, "About this carton"),
      default: () => h("p", { id: "words-text", style: "margin: 0" }, "Packed in Lyon"),
    }),
    h(J3Popover, { id: "tipped", label: "Tipped" }, {
      default: () => h(J3Tooltip, { text: "Copy the digest" }, () => h("button", { type: "button", id: "tipped-copy" }, "Copy")),
    }),
    h(J3Popover, { id: "linked", label: "Linked" }, {
      default: () => [h("a", { href: "#carton", id: "linked-first" }, "Carton"), h("button", { type: "button", id: "linked-button" }, "Ship")],
    }),
    h(J3Popover, { id: "muted", label: "Muted", disabled: true }, { default: () => h("p", "Never opens") }),
    // A trigger with a checkbox first and its toggle second: the checkbox is the anchor focus returns to.
    h(J3Popover, { id: "checked", label: "Checked" }, {
      trigger: ({ toggle, open }: { toggle: () => void; open: boolean }) => h("span", { style: "display: inline-flex; gap: 4px" }, [
        h("input", { type: "checkbox", id: "checked-box", "aria-label": "Select carton" }),
        h(J3Button, { id: "checked-toggle", "aria-expanded": String(open), onClick: toggle }, () => "Options"),
      ]),
      default: ({ close }: { close: () => void }) => h(J3Button, { id: "checked-done", onClick: close }, () => "Done"),
    }),
  ]),
  // A popover inside a scrolling box closes once its trigger scrolls out of the box.
  h("div", { id: "box", style: "height: 120px; width: 260px; overflow: auto; margin: 0 0 40px; border: 1px solid" }, [
    h("div", { style: "height: 30px" }),
    h(J3Popover, { ...tracked("boxed"), label: "Boxed" }, { default: () => h("p", { style: "margin: 0" }, "Inside a box") }),
    h("div", { style: "height: 600px" }),
  ]),
  h("j3-shadow-box", { id: "shadow-box", style: "display: block; margin: 0 0 40px" }, [
    h(J3Popover, { ...tracked("shadowed"), label: "Shadowed" }, { default: () => h("p", { style: "margin: 0" }, "Inside a shadow box") }),
  ]),
  // Four layouts where the trigger sits outside an overflow box's area yet is not clipped by it: each must stay open.
  h("div", { style: "display: flex; flex-wrap: wrap; gap: 40px; margin: 0 0 40px; align-items: flex-start" }, [
    // An absolute element whose containing block lies outside a static overflow: hidden box.
    h("div", { style: "position: relative; width: 160px; height: 80px" }, [
      h("div", { style: "overflow: hidden; height: 20px" }, [
        h("div", { style: "position: absolute; top: 40px; left: 0" }, [h(J3Popover, { ...tracked("escaped"), label: "Escaped" }, { default: () => h("p", { style: "margin: 0" }, "Escaped") })]),
      ]),
    ]),
    // A scaled scroll box, whose transformed box is larger than its untransformed client size.
    h("div", { style: "width: 300px; height: 120px" }, [
      h("div", { style: "transform: scale(1.5); transform-origin: 0 0; width: 200px; height: 80px; overflow: auto" }, [
        h("div", { style: "height: 60px" }),
        h(J3Popover, { ...tracked("scaled"), label: "Scaled" }, { default: () => h("p", { style: "margin: 0" }, "Scaled") }),
        h("div", { style: "height: 200px" }),
      ]),
    ]),
    // Overflow does not apply to an inline box: the span sits in running text, so it stays inline.
    h("div", { style: "width: 220px; line-height: 16px" }, ["Carton notes ", h("span", { id: "inline-span", style: "overflow: hidden" }, [h(J3Popover, { ...tracked("inline"), label: "Inline" }, { default: () => h("p", { style: "margin: 0" }, "Inline") })]), " follow."]),
    // Clipping on one axis only: the trigger hangs below a 20 px box whose y overflow stays visible.
    h("div", { style: "overflow-x: clip; overflow-y: visible; height: 20px; width: 160px" }, [
      h("div", { style: "height: 30px" }),
      h(J3Popover, { ...tracked("axis"), label: "Axis" }, { default: () => h("p", { style: "margin: 0" }, "Axis") }),
    ]),
  ]),
  h("div", { style: "position: fixed; bottom: 4px; left: 20px" }, [
    h(J3Popover, { id: "bottom", label: "Bottom" }, { default: () => h("p", { style: "margin: 0; height: 120px" }, "Opens above") }),
  ]),
  h("div", { style: "position: fixed; top: 60px; right: 4px" }, [
    h(J3Popover, { id: "right", label: "Right" }, { default: () => h("p", { style: "margin: 0; width: 200px" }, "Shifted inside the right edge") }),
  ]),
]).use(UI).mount(target);
