import { createApp, h, nextTick } from "vue";
import UI, { J3BarcodeLabel, J3Provider } from "../../src/index";

// The kit side of J3BarcodeLabel's v1.38 parity description (tests/parity/j3barcodelabel.mjs); no spec imports it.
// Waits for J3BarcodeLabel's async render (or error) to complete before marking parityReady so the canvas and caption
// match v1.38's settled state. Declares no custom parityInputs.
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3BarcodeLabel") {
    throw new Error(`parity-barcode.ts renders J3BarcodeLabel, not ${input.component}`);
  }

  let settled = false;
  let resolveSettled!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveSettled = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
  });

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at" }, [
          h(J3BarcodeLabel, {
            ...input.props,
            onRender: resolveSettled,
            onError: resolveSettled,
          }),
        ]),
      ]),
    ]),
  ])).use(UI).mount(target);

  void done.then(() => nextTick()).then(() => {
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
    const holder = document.getElementById("parity-at")!;
    holder.style.cssText = typeof input.width === "number"
      ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px`
      : "position: absolute; display: flex; align-items: flex-start";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
