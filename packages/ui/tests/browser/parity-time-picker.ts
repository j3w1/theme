import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3TimePicker } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of tests/parity/j3timepicker.mjs; no spec imports it.
// Per A75 / A15 ("same page layout on both sides"), the two #examples specimens accept
// exampleHeading to render the v1.38 .ex-group <small> caption above the component as
// fixture-only page layout (never in J3TimePicker itself).
export const parityInputs: readonly string[] = ["exampleHeading"];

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
  inputs?: { exampleHeading?: unknown };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3TimePicker") {
    throw new Error(`parity-time-picker.ts renders J3TimePicker, not ${input.component}`);
  }
  const props = assertParityProps("J3TimePicker", input.props ?? {});
  const heading = typeof input.inputs?.exampleHeading === "string" ? input.inputs.exampleHeading : null;

  const contentNode = () =>
    heading === null
      ? h(J3TimePicker, props)
      : h(
          "div",
          {
            class: "parity-ex-group",
            style: "position: relative; display: block; min-width: 0",
          },
          [
            h(
              "div",
              {
                style:
                  "position: absolute; bottom: 100%; left: 0; right: 0; font: 400 calc(1rem * 0.8125) / 1.6 var(--v5-type-mono)",
              },
              [
                h(
                  "small",
                  {
                    style:
                      "font-size: calc(0.846154rem * 0.8125); line-height: calc(1.230769rem * 0.8125); color: var(--color-v5-subtle); margin-bottom: 6px",
                  },
                  heading,
                ),
              ],
            ),
            h(J3TimePicker, props),
          ],
        );

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [contentNode()]),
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
    holder.style.cssText =
      typeof input.width === "number"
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
