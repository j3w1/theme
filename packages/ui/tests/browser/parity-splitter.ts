import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3Splitter } from "../../src/index";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs) for J3Splitter (packages/ui/tests/parity/
// j3splitter.mjs); no spec imports it. parity.ts mounts a component with one default-slot string; J3Splitter takes a
// first and a second slot, and as a grid it fills the width of the box it sits in. So this fixture mounts J3Splitter
// with the two pane texts from input.inputs, inside a box with the v1.38 States card cell's layout (.state-render:
// one minmax(0, 1fr) grid column, items at the start) and the container width measured by the tool (input.width from
// kit.width "container", or input.inputs.cell by viewport as a fallback), which is page layout, never the component
// (ruling A15). The geometry follows parity.ts, which runs on import and exports nothing to share: the holder sits at
// the viewport point where the v1.38 specimen sits, inside a scroller at the same place and scroll offset as the
// v1.38 specimen's own scroller, so both crops rasterise in the same kind of layer at the same sub-pixel phase.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: { first?: string; second?: string; cell?: Record<string, number> };
  slot?: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Splitter") throw new Error(`parity-splitter.ts mounts J3Splitter, not ${input.component}`);
// first and second arrive as fixture inputs; width comes from kit.width "container" (or cell by viewport).
const { first, second, cell } = input.inputs;
if (typeof first !== "string" || typeof second !== "string") throw new Error("parity-splitter.ts needs the first and second pane texts");
const shape = `${innerWidth}${matchMedia("(pointer: coarse)").matches ? "-touch" : ""}`;
const width = typeof input.width === "number" ? input.width : cell?.[shape];
if (typeof width !== "number") throw new Error(`parity-splitter.ts has no v1.38 cell width for ${shape}`);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h(J3Splitter, input.props, { first: () => first, second: () => second })]),
    ]),
  ]),
])).use(UI).mount(target);

// Geometry is set from exact numbers after mount; the tool corrects the holder from data-x and data-y, never from
// the style text, which Chromium serialises to six significant digits (460.203125 px reads back as 460.203px).
void nextTick(() => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const content = document.getElementById("parity-content")!;
  content.style.cssText = "position: relative";
  Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  // No transition on the holder: the provider's reduced-motion rule gives every element a near-zero transition, which
  // would leave the tool's placement reading the old position when it moves the holder to put the splitter in place.
  holder.style.cssText = "position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; transition: none";
  holder.style.width = `${width}px`;
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  target.dataset.parityReady = "true";
});

// The inputs this fixture consumes apart from J3Splitter's declared props (scripts/tooling/parity-lib.mjs reads this).
export const parityInputs = ["first", "second", "cell"];
