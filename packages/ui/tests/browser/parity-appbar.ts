import { createApp, h, nextTick } from "vue";
import UI, { J3AppBar, J3Button, J3Provider, J3RouteProgress, J3Tabs, J3Text } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of the J3AppBar v1.38 parity description (packages/ui/tests/parity/j3appbar.mjs); no spec imports it.
// Mounts J3AppBar with inline J3Tabs inside a box matching the v1.38 .appbar-usage container width (kit.width "container",
// page layout per A15). For the route-navigating and example-dense states, mounts inline J3RouteProgress in J3AppBar's #route slot
// (spec shell.app-bar / A84.2: immediately below the header's bottom border, never covering it), with
// example-dense's status text and search button in #actions.
export const parityInputs = ["tabs", "activeTab", "tabsLabel", "routeProgress", "statusText", "searchAction"];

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
  inputs: {
    tabs?: readonly string[];
    activeTab?: string;
    tabsLabel?: string;
    routeProgress?: number | null;
    statusText?: string | null;
    searchAction?: boolean;
  };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3AppBar") {
    throw new Error(`parity-appbar.ts mounts J3AppBar, not ${input.component}`);
  }
  const props = assertParityProps(input.component, input.props);
  const {
    tabs = ["Work", "Logs"],
    activeTab = "Work",
    tabsLabel = "Sections",
    routeProgress = null,
    statusText = null,
    searchAction = false,
  } = input.inputs;

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  const barNode = () =>
    h(J3AppBar, props, {
      default: () => h(J3Tabs, { label: tabsLabel, items: tabs, modelValue: activeTab }),
      ...(statusText || searchAction
        ? {
            actions: () => [
              ...(statusText ? [h(J3Text, { tone: "ok", text: statusText })] : []),
              ...(searchAction ? [h(J3Button, { variant: "tertiary", icon: "search", "aria-label": "Search" })] : []),
            ],
          }
        : {}),
      ...(typeof routeProgress === "number"
        ? { route: () => h(J3RouteProgress, { inline: true, progress: routeProgress, label: "Route" }) }
        : {}),
    });

  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [barNode()]),
        ]),
      ]),
    ]),
  ).use(UI).mount(target);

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
    holder.style.cssText = typeof input.width === "number"
      ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; transition: none; width: ${input.width}px`
      : "position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; transition: none";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
