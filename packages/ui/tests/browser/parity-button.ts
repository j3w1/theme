import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3Cluster, J3Provider } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of J3Button's v1.38 parity description (tests/parity/j3button.mjs); no spec imports it. It rebuilds
// the v1.38 page's own button specimens in their own contexts (A15): the Variants, Busy and Disabled rows of
// #examples (each a cluster with 8 px gaps, so every button is in a row, A18 B1), the standalone "With an icon"
// button, and the standalone primary of the States card. Labels and icons are the v1.38 specimens' own; the
// icon-only buttons' refresh glyph (16-unit box, stroke 1.35) is not in the kit's set, so it is registered as a
// custom icon. The tool places the compared button at the v1.38 specimen's viewport point; the groups sit far
// enough apart that no other button enters its crop, and they never wrap, so moving the holder moves every button
// with it. Geometry follows tests/browser/parity.ts.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; props?: Record<string, unknown>; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
const componentName = input.component;
if (componentName !== "J3Button") throw new Error(`parity-button.ts renders J3Button, not ${componentName}`);
const baseProps = assertParityProps(componentName, input.props ?? {});

const refresh = () => h("svg", {
  viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linejoin": "round",
  "stroke-linecap": "round", "aria-hidden": "true", focusable: "false",
}, [h("path", { d: "M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3" })]);

const button = (id: string, props: Record<string, unknown>, label?: string) => {
  const checked = assertParityProps(componentName, { ...baseProps, ...props, id: `pb-${id}` });
  return h(J3Button, checked, label === undefined ? undefined : () => label);
};

const groups = () => [
  h(J3Cluster, { gap: 8 }, () => [
    button("row-primary", { variant: "primary", icon: "save" }, "Save changes"),
    button("row-secondary", { variant: "secondary" }, "Preview"),
    button("row-tertiary", { variant: "tertiary" }, "Cancel"),
    button("row-danger", { variant: "danger", icon: "trash" }, "Delete workspace"),
  ]),
  h("div", [button("alone-secondary", { variant: "secondary", icon: "download" }, "Download")]),
  h(J3Cluster, { gap: 8 }, () => [
    button("busy-primary", { variant: "primary", loading: true }, "Saving"),
    button("busy-secondary", { variant: "secondary", loading: true }, "Loading"),
    button("busy-tertiary", { variant: "tertiary", loading: true }, "Cancelling"),
    button("busy-danger", { variant: "danger", loading: true }, "Deleting"),
    button("busy-icon", { variant: "secondary", loading: true, icon: "refresh" }),
  ]),
  h(J3Cluster, { gap: 8 }, () => [
    button("disabled-primary", { variant: "primary", disabled: true }, "Save changes"),
    button("disabled-secondary", { variant: "secondary", disabled: true }, "Preview"),
    button("disabled-tertiary", { variant: "tertiary", disabled: true }, "Cancel"),
    button("disabled-danger", { variant: "danger", disabled: true }, "Delete"),
    button("disabled-icon", { variant: "secondary", disabled: true, icon: "refresh" }),
  ]),
  // The tool reaches focus with Shift+Tab, then Tab. Without a stop of its own here, Shift+Tab would land on the busy
  // row's last button, which is off screen at 412 px, and scroll the page sideways (#557, A175). It draws nothing.
  h("div", { style: "position: relative" }, [
    h("span", { tabindex: 0, style: "position: absolute; top: 0; left: 0; width: 0; height: 0; outline: none" }),
    button("alone-primary", { variant: "primary" }, "Save changes"),
  ]),
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, groups())]),
    ]),
  ]),
])).use(UI, { icons: { refresh } }).mount(target);
// Preserve accessible names on the icon-only specimens without passing undeclared attrs through the mount guard (#267).
document.getElementById("pb-busy-icon")?.setAttribute("aria-label", "Refreshing");
document.getElementById("pb-disabled-icon")?.setAttribute("aria-label", "Refresh");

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
