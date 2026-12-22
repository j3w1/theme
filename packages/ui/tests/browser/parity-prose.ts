import { createApp, h, nextTick } from "vue";
import UI, { J3Prose, J3Provider } from "../../src/index";
import { highlightCode } from "../../src/code";
import { SAMPLE } from "../prose-samples";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs) for J3Prose (packages/ui/tests/parity/
// j3prose.mjs); no spec imports it. The tool passes one set of props for every state, so the v1.38 specimen's class
// arrives as a copied value and becomes the compact prop here: v1.38 draws its Compact state with the unscoped
// .held-compact rule. Both specimens sit in a States card cell (.state-render: one minmax(0, 1fr) grid column, items
// at the start), and the prose fills that cell's width, so this fixture mounts J3Prose with the copied sentence in a
// box with the cell's layout and its measured width for the viewport, which is page layout, never the component
// (ruling A15). The Markdown state's specimen is v1.38's usage sample (class prose-usage), the same Markdown as
// SAMPLE, in its usage frame (.usage-spec: one grid column, items at the start); the fixture renders SAMPLE through
// the markdown prop in a box of that frame's measured content width. The geometry follows parity.ts, which runs on import and exports nothing to share: the holder sits
// at the viewport point where the v1.38 specimen sits, inside a scroller at the same place and scroll offset as the
// v1.38 specimen's own scroller, so both crops rasterise in the same kind of layer at the same sub-pixel phase.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: { v138Class?: string; cell?: Record<string, number>; usage?: Record<string, number> };
  slot?: string;
  at: { x: number; y: number };
  scroller: Box | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Prose") throw new Error(`parity-prose.ts mounts J3Prose, not ${input.component}`);
// v138Class is the specimen's class; cell and usage are the v1.38 States cell and usage frame widths by viewport
// ("412-touch" on a touch screen), handed in input.inputs apart from the component props (P5).
const { v138Class, cell, usage } = input.inputs ?? {};
const props = input.props;
if (typeof input.slot !== "string") throw new Error("parity-prose.ts needs the specimen's text");
// The harness can overflow a phone's viewport before it is hidden, inflating innerWidth.
document.getElementById("app")?.setAttribute("hidden", "");
const shape = `${document.documentElement.clientWidth}${matchMedia("(pointer: coarse)").matches ? "-touch" : ""}`;
const classes = String(v138Class ?? "").split(/\s+/);
const markdown = classes.includes("prose-usage") ? SAMPLE : undefined;
const width = (markdown ? usage : cell)?.[shape];
if (typeof width !== "number") throw new Error(`parity-prose.ts has no v1.38 ${markdown ? "usage frame" : "cell"} width for ${shape}`);
const compact = classes.includes("held-compact");
const text = input.slot;

const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h(J3Prose, { ...props, compact, markdown }, () => text)]),
    ]),
  ]),
])).use(UI).mount(target);

// Geometry is set from exact numbers after mount; the tool corrects the holder from data-x and data-y, never from
// the style text, which Chromium serialises to six significant digits (460.203125 px reads back as 460.203px).
void (async () => {
  if (markdown) {
    const warmed = await highlightCode("pnpm add @j3w1/ui", "shell");
    if (warmed.fallback) {
      throw new Error("parity-prose.ts: Shiki failed to highlight shell");
    }
    await nextTick();
    let ready = false;
    for (let i = 0; i < 80; i += 1) {
      if (target.querySelectorAll("#parity .j3-code .j3-code-line span[style]").length > 0) {
        ready = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (!ready) {
      throw new Error("parity-prose.ts: timed out waiting for Shiki tokens inside J3Prose");
    }
  }
  await nextTick();
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const content = document.getElementById("parity-content")!;
  content.style.cssText = "position: relative";
  Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  // No transition on the holder: the provider's reduced-motion rule gives every element a near-zero transition, which
  // would leave the tool's placement reading the old position when it moves the holder.
  holder.style.cssText = "position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; transition: none";
  holder.style.width = `${width}px`;
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  target.dataset.parityReady = "true";
})();

// The inputs this fixture takes (scripts/tooling/parity-lib.mjs reads it); the tool passes them in input.inputs.
export const parityInputs = ["v138Class", "cell", "usage"];
