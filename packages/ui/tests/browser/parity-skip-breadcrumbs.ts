import { createApp, h, nextTick } from "vue";
import UI, { J3Breadcrumbs, J3Provider, J3SkipLink } from "../../src/index";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs) for J3SkipLink and J3Breadcrumbs
// (packages/ui/tests/parity/j3skiplink.mjs and j3breadcrumbs.mjs); no spec imports it. Both v1.38 specimens sit in a
// docs-page cell: the States card's .state-render, or the Examples section's .case-example, each one grid column of the
// cell's width with its items at the top. That cell is page layout, never the component (ruling A15), so this fixture
// mounts the component in a box with the same layout and the cell's measured width for the viewport, and applies to
// the component's root only the page rules v1.38's cell applies to its specimen (layout, from the description). The
// geometry follows parity.ts, which runs on import and exports nothing to share: the holder sits at the viewport
// point where the v1.38 specimen sits, inside a scroller at the same place and scroll offset as the v1.38 specimen's
// own scroller, so both crops rasterise in the same kind of layer at the same sub-pixel phase.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type Cell = Record<string, number>;
type Specimen = { cell?: Cell; layout?: string } & Record<string, unknown>;
type ParityInputs = { also?: Specimen[]; cell?: Cell; layout?: string };
type ParityInput = {
  component: string; props: Record<string, unknown>; inputs?: ParityInputs; slot?: string; at: { x: number; y: number }; scroller: Box | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
const components = { J3SkipLink, J3Breadcrumbs } as const;
const component = components[input.component as keyof typeof components];
if (!component) throw new Error(`parity-skip-breadcrumbs.ts mounts J3SkipLink or J3Breadcrumbs, not ${input.component}`);
// cell is the v1.38 cell width by viewport ("412-touch" on a touch screen); layout is the cell's own rules on the
// specimen, as an inline style on the component's root. also lists more specimens of the same component, each with its
// own props and cell (a description has one set of kit props): each sits in its own box below the first, 96 px apart,
// so no other specimen enters a crop, and the holder moves them all together.
const { also = [], cell, layout } = input.inputs ?? {};
const first: Specimen = { ...input.props, cell, layout };
// The screen's width names the viewport: on a touch screen the layout viewport can grow past it when the page is wider.
const shape = `${screen.width}${matchMedia("(pointer: coarse)").matches ? "-touch" : ""}`;
const widthOf = (cell: Cell | undefined) => {
  const width = cell?.[shape];
  if (typeof width !== "number") throw new Error(`parity-skip-breadcrumbs.ts has no v1.38 cell width for ${shape}`);
  return width;
};
const specimens = [first, ...also].map(({ cell, layout, ...props }) => ({ width: widthOf(cell), layout, props }));

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, specimens.map(({ width, layout, props }) => h("div", {
        style: `display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${width}px`,
      }, [h(component as never, { ...props, style: layout })]))),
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
  // would leave the tool's placement reading the old position when it moves the holder.
  holder.style.cssText = "position: absolute; display: grid; gap: 96px; justify-items: start; transition: none";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  // Wait a frame after mount so coarse-pointer media state settles before the tool measures.
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});

// The inputs this fixture takes apart from component props (scripts/tooling/parity-lib.mjs reads it).
export const parityInputs = ["also", "cell", "layout"];
