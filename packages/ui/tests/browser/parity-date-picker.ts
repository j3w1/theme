import { createApp, h, nextTick } from "vue";
import UI, { J3DatePicker, J3Provider } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of tests/parity/j3datepicker.mjs; no spec imports it.
// Per A15 ("same page layout on both sides"), #states .state-render aligns .j3-compact to justify-self: start
// while #examples .case-example stretches .j3-date across its 1fr grid track. containerLayout mirrors that
// parent container alignment on the fixture holder (never inside J3DatePicker itself).
export const parityInputs: readonly string[] = ["containerLayout"];

type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  left: number;
  scrollWidth?: number;
  scrollHeight?: number;
};
type ParityInput = {
  component: string;
  props?: Record<string, unknown>;
  inputs?: { containerLayout?: unknown };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3DatePicker") {
    throw new Error(`parity-date-picker.ts renders J3DatePicker, not ${input.component}`);
  }
  const props = assertParityProps("J3DatePicker", input.props ?? {});
  const layout = input.inputs?.containerLayout === "start" ? "start" : "stretch";

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [h(J3DatePicker, props)]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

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
    if (typeof input.width === "number") {
      holder.style.cssText =
        layout === "start"
          ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; align-items: start; width: ${input.width}px`
          : `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px`;
    } else {
      holder.style.cssText = "position: absolute; display: flex; align-items: flex-start";
    }
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
