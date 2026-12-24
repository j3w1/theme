import { createApp, h, nextTick, type Component } from "vue";
import UI, * as kit from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the v1.38 parity tool (scripts/tooling/parity.mjs); no spec imports it. It mounts one shipped
// component, unstyled by the fixture, with the props the tool passes, on the provider canvas. Its root sits at the
// viewport point where the v1.38 specimen sits, inside a scroller at the same place and scroll offset as the v1.38
// specimen's own scroller, so both crops rasterise in the same kind of layer at the same sub-pixel phase. A slot
// string becomes the default slot's text. With a width (a description's kit.width), the holder takes that measured
// v1.38 width and lays the component out as the docs page's one-column States card does (A15: the container width is
// page layout, so the kit takes the same width); without one, the holder sizes the component to its content.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string; props: Record<string, unknown>; slot?: string; at: { x: number; y: number }; scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
const componentName = input.component;
const component = (kit as unknown as Record<string, Component | undefined>)[componentName];
if (!component || !componentName.startsWith("J3")) throw new Error(`No shipped component ${componentName}`);
const props = assertParityProps(componentName, input.props);
const slot = input.slot;

// v1.38's docs page draws its numbered charts without frame and visible caption (html:6096-6098, A371). The donut state
// is taken from there, so its kit side gets the same page rules; nothing inside the chart is touched.
if (componentName === "J3Chart" && props.type === "donut") {
  document.head.appendChild(document.createElement("style")).textContent =
    ".j3-chart.j3-chart--donut { border: 0; padding: 0; background: none }" +
    ".j3-chart.j3-chart--donut > figcaption { position: absolute; white-space: nowrap; clip-path: inset(50%) }";
}

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(kit.J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h(component, props, slot === undefined ? undefined : () => slot)]),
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
  Object.assign(content.style, {
    width: `${Math.max(0, box.left + box.width, Number.isFinite(box.scrollWidth) ? box.scrollWidth! : 0)}px`,
    height: `${Math.max(0, box.top + box.height, Number.isFinite(box.scrollHeight) ? box.scrollHeight! : 0)}px`,
  });
  const holder = document.getElementById("parity-at")!;
  holder.style.cssText = typeof input.width === "number" ?
    `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px` :
    "position: absolute; display: flex; align-items: flex-start";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  target.dataset.parityReady = "true";
});
