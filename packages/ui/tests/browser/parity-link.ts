import { createApp, h, nextTick } from "vue";
import UI, { J3Cluster, J3Link, J3Provider } from "../../src/index";

// The kit side of J3Link's v1.38 parity description (tests/parity/j3link.mjs); no spec imports it. It rebuilds the
// v1.38 j3link page's own specimens in their own contexts (A15): the States card's standalone Default, External and
// Disabled links, the Example's external link in a cluster with 16 px gaps, and the Examples' link inside a
// paragraph (its text in v1.38's paragraph font and line). Labels and destinations are the specimens' own;
// destinations that leave the page are never followed.
// Geometry follows tests/browser/parity-button.ts.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null; width?: number | null };
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Link") throw new Error(`parity-link.ts renders J3Link, not ${input.component}`);

const link = (id: string, props: Record<string, unknown>) => h(J3Link, { id: `plk-${id}`, ...props });

const groups = () => [
  h("div", { style: "display: grid; justify-items: start" }, [link("default", { href: "#tokens", label: "Tokens reference" })]),
  h("div", { style: "display: grid; justify-items: start" }, [link("external", { href: "#tokens", label: "Release notes", external: true })]),
  h("div", { style: "display: grid; justify-items: start" }, [link("disabled", { href: "#tokens", label: "Archived link", disabled: true })]),
  h(J3Cluster, { gap: 16 }, () => [link("releases", { href: "https://github.com/j3w1/theme/releases", label: "GitHub releases" })]),
  // v1.38's paragraph: 13 px mono text on a 20 px line in the body colour, matching v1.38's measured container width.
  h("p", { style: `margin: 0; width: ${typeof input.width === "number" ? input.width : 734}px; font-family: var(--v5-type-mono); font-size: 0.8125rem; line-height: 1.25rem; color: var(--color-v5-text)` }, ["Check the ", link("prose", { href: "#contrast", label: "colour contrast table" }), " before changing the palette."]),
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
// Absolute, not fixed: no ancestor of the v1.38 specimen is fixed, and a fixed one changed how Chromium rasterised the
// icon button's copied scroller at DPR 1.25 (parity-icon-button.ts).
target.style.cssText = "position: absolute; inset: 0; margin: 0";
// The provider's reduced-motion rule gives the link's inner spans a 0.01 ms transition of every property. The tool sets
// the text scale after mount, so their font size would animate, and Chromium then measures the inline link by its own box
// (11 px at scale 0.8) and not by its ink span (14.81 px), as v1.38 and a page loaded at that scale do. The paint is the same.
const still = document.head.appendChild(document.createElement("style"));
still.textContent = "#plk-prose > .j3-link-label, #plk-prose .j3-link-ink { transition-property: none; }";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, groups())]),
    ]),
  ]),
])).use(UI).mount(target);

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
  // The paragraph's own text sets the link's line; its font must be in before the tool places the link.
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  void frame().then(frame).then(() => document.fonts.ready).then(frame).then(frame).then(() => { target.dataset.parityReady = "true"; });
});
