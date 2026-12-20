import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3MessageBubble, J3MessageList, J3Provider } from "../../src/index";

// Kit side of the C4-01 v1.38 parity descriptions (tests/parity/{j3messagebubble,j3messagelist}.mjs).
// Rebuilds each v1.38 inventory state in its own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const nodes = () => {
    if (input.component === "J3MessageBubble") {
      return [
        h(J3MessageBubble, { id: "pm-bubble-incoming", text: "Please confirm.", time: "15:20" }),
        h(J3MessageBubble, { id: "pm-bubble-own-read", text: "Please confirm.", own: true, state: "read", time: "15:20" }),
        h(
          J3MessageBubble,
          { id: "pm-bubble-square", text: "Please confirm.", state: "held", time: "15:20" },
          {
            actions: () => [
              h(J3Button, { variant: "primary" }, () => "Approve"),
              h(J3Button, { variant: "secondary" }, () => "Hold"),
            ],
          },
        ),
      ];
    }
    if (input.component === "J3MessageList") {
      const msg = [{ id: 1, sender: "Lin", text: "Ships today.", time: "09:11" }];
      return [
        h(J3MessageList, { id: "pm-list-typing", height: 150, typing: "Lin", messages: msg }),
        h(J3MessageList, { id: "pm-list-latest", height: 150, unreadCount: 3, messages: msg }),
      ];
    }
    throw new Error(`parity-messages.ts renders J3MessageBubble or J3MessageList, not ${input.component}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at" }, [
          h("div", { style: "display: grid; gap: 64px; grid-template-columns: minmax(0, 1fr); width: 100%" }, nodes()),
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
    Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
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
    target.dataset.parityReady = "true";
  });
}
