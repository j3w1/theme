import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3SidebarNav } from "../../src/index";

// The kit side of J3SidebarNav's v1.38 parity description (tests/parity/j3sidebarnav.mjs); no spec imports it. It
// rebuilds the v1.38 page's own specimens in their own contexts (A15): the States card's Active row and Disabled
// lists (the held Hover copy is never compared; hover is driven by a real pointer on the Active row list), the
// Examples list, and the Usage list of groups shrunk to its content as its usage cell (.side-usage, width
// max-content) shrinks it: 127 px at scale 1. The tool places the compared root at the v1.38 specimen's viewport point; the specimens sit far
// enough apart that no other one enters its crop, so moving the holder moves each with it. Geometry follows
// tests/browser/parity.ts.
type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3SidebarNav") throw new Error(`parity-sidebar-nav.ts renders J3SidebarNav, not ${input.component}`);

const specimens = () => [
  h(J3SidebarNav, { id: "ps-active", label: "Views", items: [{ label: "Overview" }, "Tasks"], modelValue: "Overview" }),
  h(J3SidebarNav, { id: "ps-disabled", label: "Views", items: [{ label: "Overview", disabled: true }, "Tasks"], modelValue: "Tasks" }),
  h(J3SidebarNav, { id: "ps-examples", label: "Project", items: ["Labels", "Orders", "Receipts"], modelValue: "Labels" }),
  h(J3SidebarNav, { id: "ps-count", label: "Workspace", items: ["Overview", { label: "Releases", count: 3 }, { label: "Billing", disabled: true }], modelValue: "Overview" }),
  h("div", { style: "width: max-content" }, [
    h(J3SidebarNav, {
      id: "ps-groups", label: "Workspace", modelValue: "Overview", groups: [
        { id: "Workspace", label: "Workspace", icon: "folder", items: [{ caption: "Reports" }, "Overview", { label: "Releases", count: 3 }, { label: "Billing", disabled: true }] },
        { id: "Settings", label: "Settings", open: false, items: ["Profile", "Members"] },
      ],
    }),
  ]),
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, specimens())]),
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
  requestAnimationFrame(() => requestAnimationFrame(() => { target.dataset.parityReady = "true"; }));
});
