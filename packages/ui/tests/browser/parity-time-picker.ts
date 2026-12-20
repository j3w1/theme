import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3TimePicker } from "../../src/index";

// The kit side of tests/parity/j3timepicker.mjs; no spec imports it.
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3TimePicker") {
    throw new Error(`parity-time-picker.ts renders J3TimePicker, not ${input.component}`);
  }
  const nodes = () => [
    h(J3TimePicker, { id: "ptp-usage", label: "Start time", modelValue: "09:30", minuteStep: 30 }),
    h(J3TimePicker, { id: "ptp-default", label: "Start", modelValue: "14:15", use24h: true }),
    h(J3TimePicker, { id: "ptp-invalid", label: "Start", modelValue: "14:15", use24h: true, error: "Choose a time after 09:30." }),
    h(J3TimePicker, { id: "ptp-disabled", label: "Start", modelValue: "14:15", use24h: true, disabled: true }),
    h(J3TimePicker, {
      id: "ptp-range",
      mode: "range",
      label: "Quiet hours",
      start: "22:00",
      end: "07:00",
      days: [1, 2, 3, 4, 5],
    }),
    h(J3TimePicker, { id: "ptp-duration", mode: "duration", label: "Break reminder", modelValue: "1 h" }),
  ];

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, nodes()),
          ]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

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
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
