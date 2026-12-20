import { createApp, h, nextTick } from "vue";
import UI, { J3Code, J3Provider, type J3CodeProps } from "../../src/index";
import { highlightCode } from "../../src/code";
import { assertParityProps } from "./parity-guard";

// The kit side of the C6-01 v1.38 parity description (tests/parity/j3code.mjs); no spec imports it.
// Renders only the single active specimen directly at input.at using declared J3CodeProps, and requires
// real Shiki highlighting to finish before signalling parityReady (never falling back to plain text).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props?: Partial<J3CodeProps>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3Code") {
    throw new Error(`parity-code.ts renders J3Code, not ${input.component}`);
  }

  const codeProps = assertParityProps("J3Code", { ...(input.props ?? {}), id: "pc-code" }) as unknown as J3CodeProps & { id: string };
  const expectedLang = codeProps.tabs?.[0]?.lang ?? codeProps.lang ?? "ts";

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h(J3Code, codeProps),
          ]),
        ]),
      ]),
    ]),
  ).use(UI).mount(target);

  void (async () => {
    const warmed = await highlightCode("const x = 1", expectedLang);
    if (warmed.fallback) {
      throw new Error(`parity-code.ts: Shiki failed to highlight ${expectedLang}`);
    }
    await nextTick();
    let ready = false;
    for (let i = 0; i < 80; i += 1) {
      if (target.querySelectorAll("#pc-code .j3-code-line span[style]").length > 0) {
        ready = true;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    if (!ready) {
      throw new Error(`parity-code.ts: timed out waiting for Shiki tokens on #pc-code (${expectedLang})`);
    }
    await nextTick();
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    // Preserve measured v1.38 scroller extents (A59b) so Chromium composites identically at scrollTop 0.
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
