import { createApp, h, nextTick, type Component } from "vue";
import UI, {
  J3Funnel,
  J3Gantt,
  J3Heatmap,
  J3MilestoneTrack,
  J3Provider,
  J3UptimeBar,
} from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of the C3-11 v1.38 parity descriptions (tests/parity/j3{heatmap,funnel,gantt,milestonetrack,uptimebar}.mjs).
// Mounts one shipped component at the exact v1.38 container width and viewport position; no custom parityInputs.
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
  props: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const registry: Record<string, Component> = {
    J3Heatmap,
    J3Funnel,
    J3Gantt,
    J3MilestoneTrack,
    J3UptimeBar,
  };
  const componentName = input.component;
  const component = registry[componentName];
  if (!component) {
    throw new Error(
      `parity-operations-charts.ts renders J3Heatmap, J3Funnel, J3Gantt, J3MilestoneTrack or J3UptimeBar, not ${componentName}`,
    );
  }
  const props = assertParityProps(componentName, input.props ?? {});

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [h(component, props)]),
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
    Object.assign(scroller.style, {
      left: `${box.x}px`,
      top: `${box.y}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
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
