import { createApp, h, nextTick } from "vue";
import UI, { J3HoverCard, J3Provider, J3Stack, J3Text } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of J3HoverCard's v1.38 parity description (tests/parity/j3hovercard.mjs), owned by C2.
// Mounts J3HoverCard with the exact trigger link and #card slot from v1.38's catalog.js example
// ("--accent" -> "#tokens", card with "--accent" strong + "#f73f35 · primary action and open arrows").
type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs?: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3HoverCard") throw new Error(`parity-hovercard.ts renders J3HoverCard, not ${input.component}`);
const props = assertParityProps("J3HoverCard", input.props);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [
        h(J3HoverCard, props as never, {
          default: () => h("a", { href: "#tokens" }, "--accent"),
          card: () => h(J3Stack, null, () => [
            h(J3Text, { kind: "strong", text: "--accent" }),
            h(J3Text, { text: "#f73f35 · primary action and open arrows" }),
          ]),
        }),
      ]),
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
  Object.assign(content.style, {
    width: `${Math.max(0, box.left + box.width, Number.isFinite(box.scrollWidth) ? box.scrollWidth! : 0)}px`,
    height: `${Math.max(0, box.top + box.height, Number.isFinite(box.scrollHeight) ? box.scrollHeight! : 0)}px`,
  });
  const holder = document.getElementById("parity-at")!;
  holder.style.cssText = typeof input.width === "number"
    ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px`
    : "position: absolute; display: flex; align-items: flex-start";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  if (input.inputs?.tap !== true) {
    target.dataset.parityReady = "true";
    return;
  }
  // The tap state: a finger's tap on the placed trigger, then no focus, as the tool leaves v1.38's tapped sheet.
  const link = holder.querySelector<HTMLElement>(".j3-hovercard-trigger > a")!;
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  link.click();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    target.dataset.parityReady = "true";
  }));
});

export const parityInputs = ["tap"];
