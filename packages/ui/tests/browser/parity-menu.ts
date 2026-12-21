import { createApp, h, nextTick } from "vue";
import UI, { J3Menu, J3Provider, type J3MenuEntry } from "../../src/index";

// The kit side of J3Menu's v1.38 parity description (tests/parity/j3menu.mjs), owned by C2; no spec imports it.
// v1.38's open-sample specimens hide the trigger above the panel; mounting J3Menu with a transparent 1 x 1 frameless
// anchor in its default trigger slot opens the panel 2 px below the anchor (so placing the anchor 3 px above
// input.at lands the open panel at the exact viewport coordinates where the v1.38 specimen sits without painting a
// trigger inside the crop's 4 px top margin). The example's "Export as" layers icon (16-unit box, stroke 1.35) is
// not in the kit's icon set, so it is registered as a custom icon on J3Provider, matching parity-button.ts.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
};

const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Menu") throw new Error(`parity-menu.ts renders J3Menu, not ${input.component}`);

const layers = () => h("svg", {
  viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linejoin": "round",
  "stroke-linecap": "round", "aria-hidden": "true", focusable: "false",
}, [h("g", { transform: "translate(0 -0.5)" }, [
  h("path", { d: "M8 2.5L2.5 5.5 8 8.5l5.5-3zM2.5 8.5L8 11.5l5.5-3M2.5 11.5L8 14.5l5.5-3" }),
])]);

const items = (input.props.items ?? []) as readonly J3MenuEntry[];
const props = { ...input.props, items, open: true };
// States cards set docs-only .open-sample.menu-state .j3-fly .j3-options { min-width: 150px } (156 px panel);
// sizing the invisible anchor lets J3Popover's real min-width = anchor.width match that container floor without
// adding docs-page min-width to J3Menu's component CSS (A15).
// In the example state (A55.2), v1.38 places the closed trigger button flush above .open-sample .j3-fly (gap: 0),
// so its bottom 4 px sit inside the crop's 4 px top margin; exampleTrigger renders that static page-layout trigger
// flush above the kit panel (fixture-only layout, never in J3Menu).
const anchorWidth = typeof input.inputs?.anchorWidth === "number" ? input.inputs.anchorWidth : 1;
const exampleTrigger = input.inputs?.exampleTrigger === true;
const triggerLabel = typeof input.props.label === "string" ? input.props.label : "";

// Frameless 1 px anchor opens the panel 2 px below it, so panel.top === anchor.top + 3.
const TRIGGER_OFFSET = 3;

const staticTriggerNode = () =>
  exampleTrigger
    ? h("div", {
        "aria-hidden": "true",
        style: [
          "position: absolute",
          "left: 0",
          `top: ${TRIGGER_OFFSET - 24}px`,
          "box-sizing: border-box",
          "display: inline-flex",
          "align-items: center",
          "justify-content: space-between",
          "height: var(--v5-size-control-height)",
          "padding: 0 var(--v5-size-control-padding)",
          "gap: var(--v5-size-control-icon-gap)",
          "border: var(--v5-size-hair) solid var(--color-v5-structure)",
          "border-radius: 0",
          "background-color: var(--color-v5-canvas)",
          "color: var(--color-v5-text)",
          "font-family: var(--v5-type-mono)",
          "font-size: var(--v5-type-font-ui)",
          "font-weight: var(--font-weight-regular)",
          "line-height: calc(1.384615rem * 0.8125)",
          "white-space: nowrap",
          "pointer-events: none",
        ].join("; "),
      }, [
        h("span", { style: "min-width: 0; line-height: calc(1.384615rem * 0.8125)" }, triggerLabel),
        h("span", {
          style: "width: 8px; height: 5px; display: grid; place-items: center; flex: none; color: var(--color-v5-rose)",
        }, [
          h("svg", {
            width: 8, height: 5, viewBox: "0 0 8 5", fill: "none",
            stroke: "currentColor", "stroke-width": "1.5",
            "stroke-linecap": "round", "stroke-linejoin": "round",
          }, [h("path", { d: "M.75 .75 4 4.25 7.25 .75" })]),
        ]),
      ])
    : null;

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [
        staticTriggerNode(),
        h(J3Menu, props as never, {
          default: () => h("span", { "aria-hidden": "true", style: `display: block; width: ${anchorWidth}px; height: 1px` }),
        }),
      ]),
    ]),
  ]),
])).use(UI, { icons: { layers } }).mount(target);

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
  holder.dataset.y = String(input.at.y - TRIGGER_OFFSET - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  // Re-run popup placement after moving the trigger holder so the anchored panel lands on input.at.
  window.dispatchEvent(new Event("resize"));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    // Blur initial programmatic focus from opening so rest / hover captures are not in :focus-visible.
    (document.activeElement as HTMLElement | null)?.blur?.();
    target.dataset.parityReady = "true";
  }));
});

export const parityInputs = ["anchorWidth", "exampleTrigger"];
