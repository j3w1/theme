import { createApp, h, nextTick } from "vue";
import UI, { J3Cluster, J3IconButton, J3Provider, J3Tooltip, type J3IconButtonProps } from "../../src/index";

// The kit side of J3IconButton's v1.38 parity description (tests/parity/j3iconbutton.mjs); no spec imports it. It
// rebuilds the v1.38 j3iconbutton page's own specimens in their own contexts (A15): the States card's standalone
// Default, Busy and Disabled buttons, the Examples' standalone toggle in its tooltip, and the Example's cluster with
// 8 px gaps, where every button is in a row (A18 B1). Labels and icons are the specimens' own; the refresh glyph
// (16-unit box, stroke 1.35) is not in the kit's set, so it is registered as a custom icon, as parity-button.ts
// does. Geometry follows tests/browser/parity-button.ts.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3IconButton") throw new Error(`parity-icon-button.ts renders J3IconButton, not ${input.component}`);

const refresh = () => h("svg", {
  viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linejoin": "round",
  "stroke-linecap": "round", "aria-hidden": "true", focusable: "false",
}, [h("path", { d: "M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3" })]);

const button = (id: string, props: J3IconButtonProps & Record<string, unknown>) => h(J3IconButton, { id: `pib-${id}`, ...props });

const groups = () => [
  h("div", [button("default", { label: "Refresh", icon: "refresh" })]),
  h("div", [button("busy", { label: "Refresh", icon: "refresh", variant: "secondary", loading: true })]),
  h("div", [button("disabled", { label: "Refresh", icon: "refresh", disabled: true })]),
  h("div", [h(J3Tooltip, { text: "Pin window", shortcut: "P" }, () => button("toggle", { label: "Pin window", icon: "pin", "aria-pressed": "true" }))]),
  h(J3Cluster, { gap: 8 }, () => [
    button("row-refresh", { label: "Refresh", icon: "refresh" }),
    button("row-copy", { label: "Copy link", icon: "copy", variant: "secondary" }),
    button("row-pin", { label: "Pin panel", icon: "pin", "aria-pressed": "false" }),
    button("row-close", { label: "Close", icon: "close" }),
    button("row-busy", { label: "Saving", icon: "save", loading: true }),
    button("row-disabled", { label: "Unavailable", icon: "plus", disabled: true }),
  ]),
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
// Absolute, not fixed: no ancestor of the v1.38 specimen is fixed, and under a fixed one Chromium rasterised the copied
// scroller a fraction of a pixel to the left at 412 px and DPR 1.25.
target.style.cssText = "position: absolute; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, groups())]),
    ]),
  ]),
])).use(UI, { icons: { refresh } }).mount(target);

void nextTick(() => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const content = document.getElementById("parity-content")!;
  content.style.cssText = "position: relative";
  Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
  const holder = document.getElementById("parity-at")!;
  // The provider's reduced-motion rule gives every descendant a 0.01 ms transition of every property; the holder must
  // move at once when the tool places it.
  holder.style.cssText = "position: absolute; display: flex; align-items: flex-start; transition-property: none";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  // The row flag is set from a frame after mount (useButtonRow); wait for it before the tool measures.
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});
