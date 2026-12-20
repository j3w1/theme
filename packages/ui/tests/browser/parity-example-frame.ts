import { createApp, h, nextTick } from "vue";
import UI, { J3Provider } from "../../src/index";
import { J3ExampleFrame } from "../../src/docs";
import { highlightCode } from "../../src/code";

// The kit side of the C6-04 v1.38 parity description (tests/parity/j3exampleframe.mjs); no spec imports it.
// Rebuilds the v1.38 J3ExampleFrame inventory state in its own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

const SAMPLE_CODE = '<J3Status state="ok" label="Delivered" />';

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3ExampleFrame") {
    throw new Error(`parity-example-frame.ts renders J3ExampleFrame, not ${input.component}`);
  }

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h(J3ExampleFrame, {
              id: "pe-source-open",
              code: SAMPLE_CODE,
              playground: "playground-j3status",
              expanded: true,
            }),
          ]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void (async () => {
    await highlightCode(SAMPLE_CODE, "vue");
    await nextTick();
    for (let i = 0; i < 40; i += 1) {
      const highlighted = target.querySelectorAll(".j3-code .j3-code-line span[style]").length;
      if (highlighted > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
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
    holder.style.cssText = typeof input.width === "number"
      ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px; transition-property: none`
      : "position: absolute; display: flex; align-items: flex-start; transition-property: none";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  })();
}
