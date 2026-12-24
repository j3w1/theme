import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3MessageBubble, J3Provider } from "../../src/index";

// Kit side of the J3MessageBubble v1.38 parity description (tests/parity/j3messagebubble.mjs).
// Mounts one J3MessageBubble per capture, adding the #actions slot for State 3 (Square controls)
// which parity.ts's text-only slot cannot express. inList draws the bubble inside J3MessageList's class, for a v1.38
// specimen that sits in a conversation; above is the message of the same sender just over it, whose lower edge is
// inside the crop.
export const parityInputs: readonly string[] = ["inList", "above"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs?: { inList?: boolean; above?: Record<string, unknown> };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3MessageBubble") {
    throw new Error(`parity-messages.ts renders J3MessageBubble, not ${input.component}`);
  }
  const isSquareActions = input.props.id === "pm-bubble-square";
  const above = input.inputs?.above;
  const slotClass = "j3-message-list-slot j3-message-list-slot--grouped";

  const bubble = () => h(
    J3MessageBubble,
    input.props,
    isSquareActions
      ? {
          actions: () => [
            h(J3Button, { variant: "primary" }, () => "Approve"),
            h(J3Button, { variant: "secondary" }, () => "Hold"),
          ],
        }
      : undefined,
  );

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at", class: input.inputs?.inList ? "j3-message-list" : undefined }, [
          above ? h("div", { class: slotClass }, [h(J3MessageBubble, above)]) : null,
          above ? h("div", { class: slotClass }, [bubble()]) : bubble(),
        ]),
      ]),
    ]),
  ])).use(UI).mount(target);

  void nextTick(() => {
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    // overflow-anchor: none ensures parity.mjs's top adjustment moves the root without Chromium scroll-anchoring cancelling it.
    scroller.style.cssText = "position: absolute; overflow: auto; overflow-anchor: none; scrollbar-width: none";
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
