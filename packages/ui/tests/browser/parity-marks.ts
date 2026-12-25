import { createApp, h, nextTick } from "vue";
import UI, { J3Chip, J3PlatformMark, J3Provider, registerMarks } from "../../src/index";

// The kit side of the C5-01 v1.38 parity description (tests/parity/j3platformmark.mjs); no spec imports it.
// Rebuilds the v1.38 #j3platformmark registered-mark specimens in their J3Chip context (A15) and declares
// no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

const PARITY_MARKS = {
  north: { svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>', color: "#ffa2a7" },
  east: { svg: '<svg viewBox="0 0 16 16"><path d="M3 1 15 8 3 15V10L8 8 3 6Z"/></svg>', color: "#07c160" },
  studio: { svg: '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>', color: "#d9a6ff" },
};

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3PlatformMark") {
    throw new Error(`parity-marks.ts renders J3PlatformMark, not ${input.component}`);
  }

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  const app = createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at" }, [
          h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, [
            h(J3Chip, null, () => [h(J3PlatformMark, { id: "pm-north", platform: "north" }), "north"]),
            h(J3Chip, null, () => [h(J3PlatformMark, { id: "pm-east", platform: "east" }), "east"]),
            h(J3Chip, null, () => [h(J3PlatformMark, { id: "pm-studio", platform: "studio" }), "studio"]),
          ]),
        ]),
      ]),
    ]),
  ])).use(UI);
  registerMarks(PARITY_MARKS, app);
  app.mount(target);

  void nextTick(() => {
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
    const holder = document.getElementById("parity-at")!;
    holder.style.cssText = "position: absolute; display: flex; align-items: flex-start; transition-property: none";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
