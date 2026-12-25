import { createApp, h, nextTick } from "vue";
import UI, { J3Provider } from "../../src/index";
import { J3ExampleFrame, type J3ExampleFrameProps } from "../../src/docs";
import { highlightCode } from "../../src/code";
import { assertParityProps } from "./parity-guard";

// The kit side of the C6-04 v1.38 parity description (tests/parity/j3exampleframe.mjs); no spec imports it.
// Validates declared J3ExampleFrameProps through assertParityProps and requires real Shiki highlighting
// to finish before signalling parityReady (never falling back to plain text).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props?: Partial<J3ExampleFrameProps>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3ExampleFrame") {
    throw new Error(`parity-example-frame.ts renders J3ExampleFrame, not ${input.component}`);
  }

  const frameProps = assertParityProps("J3ExampleFrame", {
    ...(input.props ?? {}),
    id: "pe-source-open",
  }) as unknown as J3ExampleFrameProps & { id: string };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h(J3ExampleFrame, frameProps),
          ]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void (async () => {
    const warmed = await highlightCode(frameProps.code ?? "<div />", "vue");
    if (warmed.fallback) {
      throw new Error("parity-example-frame.ts: Shiki failed to highlight vue");
    }
    await nextTick();
    let ready = false;
    for (let i = 0; i < 80; i += 1) {
      if (target.querySelectorAll("#pe-source-open .j3-code .j3-code-line span[style]").length > 0) {
        ready = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (!ready) {
      throw new Error("parity-example-frame.ts: timed out waiting for Shiki tokens inside J3ExampleFrame");
    }
    await nextTick();
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    // Match v1.38's scroller scrollWidth/scrollHeight (A59b) so Chromium composites identically to v1.38.
    Object.assign(content.style, {
      width: `${Math.max(0, box.left + box.width, Number.isFinite(box.scrollWidth) ? box.scrollWidth! : 0)}px`,
      height: `${Math.max(0, box.top + box.height, Number.isFinite(box.scrollHeight) ? box.scrollHeight! : 0)}px`,
    });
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
