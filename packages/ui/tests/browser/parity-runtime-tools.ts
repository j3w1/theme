import { createApp, h, nextTick } from "vue";
import UI, {
  J3Diagnostics,
  J3JsonViewer,
  J3LogViewer,
  J3Provider,
  type J3LogViewerItem,
} from "../../src/index";

// The kit side of the C6-07 v1.38 parity descriptions (tests/parity/{j3logviewer,j3jsonviewer,j3diagnostics}.mjs).
// Rebuilds each v1.38 inventory state in its own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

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
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

const logItems: J3LogViewerItem[] = Array.from({ length: 40 }, (_, index) => ({
  level: (["info", "ok", "warning", "error"] as const)[index % 4],
  text: `19:01:${String(12 + index).padStart(2, "0")}  ${["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"][index % 4]}`,
}));

if (input) {
  const nodes = () => {
    if (input.component === "J3LogViewer") {
      return [
        h(J3LogViewer, {
          id: "pd-log-following",
          items: logItems,
          follow: true,
          height: 104,
        }),
        h(J3LogViewer, {
          id: "pd-log-paused",
          items: logItems,
          follow: false,
          height: 104,
        }),
      ];
    }
    if (input.component === "J3JsonViewer") {
      return [
        h(J3JsonViewer, {
          id: "pd-json-expanded",
          value: { file: "draft", count: 2 },
        }),
        h(J3JsonViewer, {
          id: "pd-json-collapsed",
          value: { config: { count: 2 } },
        }),
      ];
    }
    if (input.component === "J3Diagnostics") {
      return [
        h(J3Diagnostics, {
          id: "pd-diag-error",
          items: [{ file: "App.vue", line: 12, state: "error", message: "Missing label" }],
        }),
        h(J3Diagnostics, {
          id: "pd-diag-warning",
          items: [{ file: "App.vue", line: 12, state: "warning", message: "Unused role" }],
        }),
        h(J3Diagnostics, {
          id: "pd-diag-clean",
          items: [],
        }),
      ];
    }
    throw new Error(`parity-runtime-tools.ts renders J3LogViewer, J3JsonViewer or J3Diagnostics, not ${input.component}`);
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
  });
}
