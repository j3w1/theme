import { createApp, h, nextTick } from "vue";
import UI, {
  J3AppBar, J3Button, J3Cluster, J3Icon, J3IconButton, J3Menu, J3Popover, J3Provider, J3RouteProgress, J3Select, J3Status, J3Switch, J3Tabs,
  J3ToggleButton,
} from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of the J3AppBar v1.38 parity descriptions (packages/ui/tests/parity/j3appbar.mjs and j3appbar-gallery.mjs);
// no spec imports it.
// Mounts J3AppBar with inline J3Tabs inside a box matching the v1.38 .appbar-usage container width (kit.width "container",
// page layout per A15). For the route-navigating state, mounts inline J3RouteProgress in J3AppBar's #route slot
// (spec shell.app-bar / A84.2: immediately below the header's bottom border, never covering it).
// With gallery set, the bar holds the same children as v1.38's full app-bar sample on its Shell gallery page (A267).
// The sample's six icons (16-unit box, stroke 1.35) are not in the kit's icon set, so they are registered as custom icons
// with v1.38's own shapes, as parity-button.ts does.
export const parityInputs = ["tabs", "activeTab", "tabsLabel", "routeProgress", "gallery"];

const glyph = (...shapes: [tag: string, attrs: Record<string, string>][]) => () => h("svg", {
  viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linejoin": "round",
  "stroke-linecap": "round", "aria-hidden": "true", focusable: "false",
}, shapes.map(([tag, attrs]) => h(tag, attrs)));
const galleryIcons = {
  globe: glyph(["circle", { cx: "8", cy: "8", r: "5.5" }], ["path", { d: "M2.5 8h11M8 2.5c2 2 2 9 0 11c-2-2-2-9 0-11z" }]),
  down: glyph(["path", { d: "M4.5 6.2L8 9.8l3.5-3.6" }]),
  agents: glyph(
    ["circle", { cx: "8", cy: "8", r: "1.6", transform: "translate(0 0.5)" }],
    ["path", { d: "M8 2v4.4M3 13l3.8-3.4M13 13l-3.8-3.4", transform: "translate(0 0.5)" }],
  ),
  inbox: glyph(["path", { d: "M2 9.5 4 3.5h8l2 6v3H2zM2 9.5h3.5l1 1.5h3l1-1.5H14" }]),
  stop: glyph(["path", { d: "M4 4h8v8H4z" }]),
  more: glyph(...["3.5", "8", "12.5"].map((cx): [string, Record<string, string>] => ["circle", { cx, cy: "8", r: "1.1" }])),
};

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
    gallery?: boolean;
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
  const { tabs = ["Work", "Logs"], activeTab = "Work", tabsLabel = "Sections", routeProgress = null, gallery = false } = input.inputs;

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  const galleryBar = () =>
    h(J3AppBar, props, {
      brand: () =>
        h(J3Select<string>, { options: ["Overview", "Releases", "Settings"], modelValue: "Overview" }, {
          trigger: ({ toggle, open }: { toggle: () => void; open: boolean }) =>
            h(J3Button, { icon: "globe", "aria-label": "Workspace", "aria-expanded": open, onClick: toggle }, () => h(J3Icon, { name: "down", size: 12 })),
        }),
      actions: () => [
        h(J3Popover, { label: "0", icon: "agents" }, () => h(J3Status, { state: "idle", label: "No active agents" })),
        h(J3Cluster, { gap: 8 }, () => [
          h(J3Popover, { label: "Inbox" }, {
            trigger: ({ toggle }: { toggle: () => void }) => h(J3IconButton, { icon: "inbox", label: "Inbox", onClick: toggle }),
            default: () => "Nothing new",
          }),
          h(J3Switch, { label: "Auto", modelValue: false }),
          h(J3ToggleButton, { label: "Stop", icon: "stop", variant: "danger", modelValue: false }),
          h(J3Menu, { label: "More", items: ["Activity", "Settings"] }, {
            default: ({ toggle }: { toggle: () => void }) => h(J3IconButton, { icon: "more", label: "More", onClick: toggle }),
          }),
        ]),
      ],
    });
  const barNode = () => gallery ? galleryBar() :
    h(J3AppBar, props, {
      default: () => h(J3Tabs, { label: tabsLabel, items: tabs, modelValue: activeTab }),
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
  ).use(UI, { icons: gallery ? galleryIcons : {} }).mount(target);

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
