import { createApp, h, nextTick } from "vue";
import UI, { J3DiffView, J3Provider, J3Terminal } from "../../src/index";
import { highlightCode } from "../../src/code";

// The kit side of the C6-06 v1.38 parity descriptions (tests/parity/{j3diffview,j3terminal}.mjs); no spec imports it.
// Rebuilds each v1.38 inventory state in its own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const nodes = () => {
    if (input.component === "J3DiffView") {
      return [
        h(J3DiffView, {
          id: "pd-diff-added",
          language: "js",
          lines: [{ kind: "add", text: "const count = 1" }],
        }),
        h(J3DiffView, {
          id: "pd-diff-removed",
          language: "js",
          lines: [{ kind: "remove", text: "const count = 2" }],
        }),
        h(J3DiffView, {
          id: "pd-diff-changed",
          language: "js",
          lines: [{ kind: "change", text: "const count = 3" }],
        }),
      ];
    }
    if (input.component === "J3Terminal") {
      return [
        h(J3Terminal, {
          id: "pd-term-running",
          lines: [{ text: "Running checks…" }],
          running: "Running checks",
        }),
        h(J3Terminal, {
          id: "pd-term-exit-0",
          lines: [{ parts: [["✓ exit 0 · 1.2 s", "ok"]] }],
        }),
        h(J3Terminal, {
          id: "pd-term-exit-1",
          lines: [{ parts: [["× exit 1 · failed", "error"]] }],
        }),
      ];
    }
    throw new Error(`parity-diff-terminal.ts renders J3DiffView or J3Terminal, not ${input.component}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h("div", { style: "display: grid; gap: 64px; grid-template-columns: minmax(0, 1fr); width: 100%" }, nodes()),
          ]),
        ]),
      ]),
    ]),
  ).use(UI).mount(target);

  void (async () => {
    if (input.component === "J3DiffView") {
      const warmed = await highlightCode("const count = 1", "js");
      if (warmed.fallback) {
        throw new Error("parity-diff-terminal.ts: Shiki failed to highlight js");
      }
      await nextTick();
      const ids = ["#pd-diff-added", "#pd-diff-removed", "#pd-diff-changed"];
      let ready = false;
      for (let i = 0; i < 80; i += 1) {
        if (ids.every((id) => target.querySelectorAll(`${id} .j3-diff-text span[style]`).length > 0)) {
          ready = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      if (!ready) {
        throw new Error("parity-diff-terminal.ts: timed out waiting for Shiki tokens inside J3DiffView");
      }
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
