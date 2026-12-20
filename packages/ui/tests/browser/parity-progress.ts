import { createApp, h, nextTick } from "vue";
import UI, {
  J3LoadingIndicator,
  J3Progress,
  J3Provider,
  J3RouteProgress,
  J3Skeleton,
} from "../../src/index";

// The kit side of the C3-02 v1.38 parity descriptions (tests/parity/j3{skeleton,loadingindicator,progress,routeprogress}.mjs);
// no spec imports it. Declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props?: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  containerWidth?: number;
};

const input = (window as unknown as { parityInput: ParityInput }).parityInput;
const containerWidth = typeof input.containerWidth === "number" && input.containerWidth > 0 ? `${input.containerWidth}px` : undefined;

const specimens = () => {
  if (input.component === "J3Skeleton") {
    const style = `width: ${containerWidth ?? "359px"}`;
    return [
      h("div", { style }, [h(J3Skeleton, { id: "pp-skel-lines", lines: 3 })]),
      h("div", { style }, [h(J3Skeleton, { id: "pp-skel-avatar", lines: 3, avatar: true })]),
    ];
  }
  if (input.component === "J3LoadingIndicator") {
    return [
      h(J3LoadingIndicator, { id: "pp-load-sm", size: "sm", label: "Syncing" }),
      h(J3LoadingIndicator, { id: "pp-load-md", size: "md", label: "Syncing" }),
      h(J3LoadingIndicator, { id: "pp-load-lg", size: "lg", label: "Syncing" }),
    ];
  }
  if (input.component === "J3Progress") {
    const stateWidth = `width: ${containerWidth ?? "234px"}`;
    const capWidth = `width: ${containerWidth ?? "416px"}`;
    return [
      h("div", { style: stateWidth }, [h(J3Progress, { id: "pp-prog-det", label: "Publishing", value: 68 })]),
      h("div", { style: stateWidth }, [h(J3Progress, { id: "pp-prog-indet", label: "Publishing" })]),
      h("div", { style: capWidth }, [
        h(J3Progress, {
          id: "pp-prog-cap-det",
          caption: "Packing @j3w1/ui tarball (3 px solid red · 100 ms)",
          label: "Packing release",
          value: 68,
        }),
      ]),
      h("div", { style: capWidth }, [
        h(J3Progress, {
          id: "pp-prog-cap-indet",
          caption: "Indeterminate (30% solid red segment · 1.1 s per loop)",
          label: "Working",
        }),
      ]),
    ];
  }
  if (input.component === "J3RouteProgress") {
    const hostStyle = `position: relative; width: ${containerWidth ?? "734px"}; height: 36px`;
    return [
      h("div", { style: hostStyle }, [
        h(J3RouteProgress, { id: "pp-route-idle", inline: true, state: "idle", label: "Opening route" }),
      ]),
      h("div", { style: hostStyle }, [
        h(J3RouteProgress, { id: "pp-route-active", inline: true, progress: 54, label: "Opening route" }),
      ]),
      h("div", { style: hostStyle }, [
        h(J3RouteProgress, { id: "pp-route-trickle", inline: true, loading: true, label: "Opening route" }),
      ]),
    ];
  }
  throw new Error(`parity-progress.ts does not render ${input.component}`);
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
          h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, specimens()),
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
  Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  holder.style.cssText = "position: absolute; display: flex; align-items: flex-start; transition-property: none";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});
