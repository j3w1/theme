import { createApp, h, nextTick, type VNode } from "vue";
import UI, { J3Button, J3Page, J3PageHeader, J3Provider, J3Status, type J3StatusState } from "../../src/index";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs) for J3Page and J3PageHeader (packages/ui/tests/
// parity/j3page.mjs and j3pageheader.mjs); no spec imports it. parity.ts mounts a component with one default-slot
// string; the v1.38 specimens hold a J3Status line (J3Page) and a J3Button in the actions slot (J3PageHeader), and as a
// grid or a flex row each fills the width of the box it sits in. So this fixture mounts the component with the texts
// the tool copied from the v1.38 specimen, the status line or the action button built from them, inside a box with the
// width of the v1.38 example frame's content for the viewport, which is page layout, never the component (ruling A15).
// The geometry follows parity.ts, which runs on import and exports nothing to share: the holder sits at the viewport
// point where the v1.38 specimen sits, inside a scroller at the same place and scroll offset as the v1.38 specimen's
// own scroller, so both crops rasterise in the same kind of layer at the same sub-pixel phase.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: { status?: string; statusState?: string; action?: string; cell?: Record<string, number> };
  slot?: string;
  at: { x: number; y: number };
  scroller: Box | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Page" && input.component !== "J3PageHeader") {
  throw new Error(`parity-page.ts mounts J3Page or J3PageHeader, not ${input.component}`);
}
// Hide the harness's own wide button row before reading innerWidth: on a mobile/touch viewport (isMobile: true),
// Chromium expands the layout viewport to fit visible content wider than 412 px.
document.getElementById("app")?.setAttribute("hidden", "");
// status and statusState make J3Page's status line; action is J3PageHeader's action label; cell is the v1.38 content
// width by viewport ("412-touch" on a touch screen). Declared below in parityInputs and passed apart from component props.
const { status, statusState, action, cell } = input.inputs;
const props = input.props;
const shape = `${innerWidth}${matchMedia("(pointer: coarse)").matches ? "-touch" : ""}`;
const width = cell?.[shape];
if (typeof width !== "number") throw new Error(`parity-page.ts has no v1.38 content width for ${shape}`);

let content: () => VNode;
if (input.component === "J3Page") {
  if (typeof status !== "string" || typeof statusState !== "string") throw new Error("parity-page.ts needs J3Page's status line");
  content = () => h(J3Page, props, () => h(J3Status, { state: statusState as J3StatusState, label: status }));
} else {
  if (typeof action !== "string") throw new Error("parity-page.ts needs J3PageHeader's action label");
  content = () => h(J3PageHeader, props, { actions: () => h(J3Button, null, () => action) });
}

const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [h("div", { id: "parity-content" }, [h("div", { id: "parity-at" }, [content()])])]),
])).use(UI).mount(target);

// Geometry is set from exact numbers after mount; the tool corrects the holder from data-x and data-y, never from
// the style text, which Chromium serialises to six significant digits (460.203125 px reads back as 460.203px).
void nextTick(() => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const inner = document.getElementById("parity-content")!;
  inner.style.cssText = "position: relative";
  Object.assign(inner.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  // No transition on the holder: the provider's reduced-motion rule gives every element a near-zero transition, which
  // would leave the tool's placement reading the old position when it moves the holder.
  holder.style.cssText = "position: absolute; display: block; transition: none";
  holder.style.width = `${width}px`;
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  target.dataset.parityReady = "true";
});

// The inputs this fixture consumes apart from component props (scripts/tooling/parity-lib.mjs reads it).
export const parityInputs = ["status", "statusState", "action", "cell"];
