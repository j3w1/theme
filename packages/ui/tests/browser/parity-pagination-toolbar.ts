import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3Pagination, J3Provider, J3Toolbar } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of C2-09 v1.38 parity descriptions (tests/parity/j3pagination.mjs, tests/parity/j3toolbar.mjs).
export const parityInputs: readonly string[] = ["toolbarLine", "saveBusy"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props?: Record<string, unknown>;
  inputs?: { toolbarLine?: boolean; saveBusy?: boolean };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3Pagination" && input.component !== "J3Toolbar") {
    throw new Error(`parity-pagination-toolbar.ts does not render ${input.component}`);
  }

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  const rawProps = { ...(input.props ?? {}) };
  const lineMode = Boolean(input.inputs?.toolbarLine);
  const saveBusy = Boolean(input.inputs?.saveBusy);

  const renderNode = () => {
    if (input.component === "J3Pagination") {
      const checked = assertParityProps("J3Pagination", { ...rawProps, id: "parity-pagination" });
      return h(J3Pagination, checked);
    }
    const checked = assertParityProps("J3Toolbar", { ...rawProps, id: "parity-toolbar" });
    if (lineMode) {
      // Matches v1.38 docs-site-v1.38.html:6067 (.toolbar-line) for the state-demo.js:61 Busy action specimen.
      return h("div", {
        id: "parity-toolbar-line",
        style: "display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; font-size: 1rem; line-height: 1.6",
      }, [
        h(J3Toolbar, { ...checked, style: "flex: none" }),
        h(J3Button, { loading: saveBusy }, () => "Save"),
      ]);
    }
    return h(J3Toolbar, checked);
  };

  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [renderNode()]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void (async () => {
    await nextTick();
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
