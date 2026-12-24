import { createApp, defineComponent, h, nextTick, provide } from "vue";
import UI, { J3ImageViewer, J3Lightbox, J3Provider } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the C5-06 v1.38 parity descriptions (tests/parity/j3imageviewer.mjs and j3lightbox.mjs); no spec
// imports it. The lightbox is the docs' inline specimen, so it mounts under provide("j3-specimen", true).
export const parityInputs = ["stage"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs?: { stage?: string };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3ImageViewer" && input.component !== "J3Lightbox") {
    throw new Error(`parity-image-viewer.ts renders J3ImageViewer or J3Lightbox, not ${input.component}`);
  }
  const props = assertParityProps(input.component, input.props);
  const lightboxState = input.inputs?.stage === "lightbox-state";
  if (lightboxState) {
    // v1.38's docs page, not its component, sizes the picture and hides the hints in a state sample (html:6006-6012).
    const style = document.createElement("style");
    style.textContent = "#parity-at .j3-lightbox-image { max-height: 120px !important; } #parity-at .j3-lightbox-hint { display: none !important; }";
    document.head.appendChild(style);
  }

  const Host = defineComponent(() => {
    // Only the lightbox: the image viewer's closed shortcuts sheet would show as an empty inline frame.
    if (input.component === "J3Lightbox") provide("j3-specimen", true);
    return () => (input.component === "J3Lightbox" ? h(J3Lightbox, props) : h(J3ImageViewer, props));
  });

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () =>
      h("div", { id: "parity-scroller" }, h("div", { id: "parity-content" }, h("div", { id: "parity-at" }, h(Host))))),
  ).use(UI).mount(target);

  void (async () => {
    await nextTick();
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
    const width = typeof input.width === "number" ? input.width : lightboxState ? 280 : null;
    holder.style.cssText = width === null
      ? "position: absolute; display: flex; align-items: flex-start; transition-property: none"
      : `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${lightboxState ? Math.min(width, 280) : width}px; transition-property: none`;
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    // The capture waits for the pictures: lazy thumbnails load once the holder is in place.
    await Promise.all([...holder.querySelectorAll("img")].map((image) => {
      image.loading = "eager";
      return image.decode();
    }));
    target.dataset.parityReady = "true";
  })();
}
