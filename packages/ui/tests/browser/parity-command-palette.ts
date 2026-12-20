import { createApp, defineComponent, h, nextTick, provide } from "vue";
import UI, { J3CommandPalette, J3Provider } from "../../src/index";

// The kit side of the C2-13 v1.38 parity description (tests/parity/j3commandpalette.mjs); no spec imports it.
// Rebuilds the two v1.38 #j3commandpalette inventory states (Active match; Empty results) as inline specimens
// matching v1.38's Stage.vue (provide("j3-specimen", true)) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

const ACTIVE_ITEMS = [
  {
    label: "Open tokens",
    group: "Foundations",
    icon: "arrow",
    details: "Foundations › Tokens",
    shortcut: ["↵"],
  },
];

const SpecimenRoot = defineComponent({
  setup() {
    provide("j3-specimen", true);
    return () =>
      h("div", { style: "display: grid; gap: 64px; grid-template-columns: minmax(0, 1fr); width: 100%" }, [
        h(J3CommandPalette, {
          id: "pcp-active",
          open: true,
          title: "Commands",
          items: ACTIVE_ITEMS,
        }),
        h(J3CommandPalette, {
          id: "pcp-empty",
          open: true,
          title: "Commands",
          items: [],
        }),
      ]);
  },
});

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3CommandPalette") {
    throw new Error(`parity-command-palette.ts renders J3CommandPalette, not ${input.component}`);
  }

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [h(SpecimenRoot)]),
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
