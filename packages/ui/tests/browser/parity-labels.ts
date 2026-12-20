import { createApp, h, nextTick, type Component } from "vue";
import UI, { J3Avatar, J3Badge, J3Chip, J3Provider } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the C3-01 v1.38 parity descriptions (tests/parity/{j3badge,j3chip,j3avatar}.mjs); no spec imports it.
// Rebuilds each v1.38 specimen in its own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = { component: string; props?: Record<string, unknown>; at: { x: number; y: number }; scroller: Box | null };
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const componentName = input.component;
  const baseProps = assertParityProps(componentName, input.props ?? {});
  const mount = (
    comp: Component,
    specimenProps: Record<string, unknown>,
    slot?: () => unknown,
  ) => h(comp, assertParityProps(componentName, { ...baseProps, ...specimenProps }), slot);
  const nodes = () => {
    if (componentName === "J3Badge") {
      return [
        mount(J3Badge, { id: "pl-badge-ok", label: "ok", tone: "ok" }),
        mount(J3Badge, { id: "pl-badge-warn", label: "warning", tone: "warning" }),
        mount(J3Badge, { id: "pl-badge-danger", label: "error", tone: "error" }),
        mount(J3Badge, { id: "pl-badge-info", label: "info", tone: "info" }),
      ];
    }
    if (componentName === "J3Chip") {
      return [
        mount(J3Chip, { id: "pl-chip-default", label: "Forms", pressed: false }),
        mount(J3Chip, { id: "pl-chip-selected", label: "Forms", pressed: true }),
        mount(J3Chip, { id: "pl-chip-disabled", label: "Archived", pressed: false, disabled: true }),
        mount(J3Chip, { id: "pl-chip-count-on", pressed: true }, () => [h("span", "All"), h(J3Badge, { label: "70" })]),
        mount(J3Chip, { id: "pl-chip-count-off", pressed: false }, () => [h("span", "New"), h(J3Badge, { label: "10" })]),
        mount(J3Chip, { id: "pl-chip-removable", label: "Ready", removable: true }),
        mount(J3Chip, { id: "pl-chip-violet", label: "Violet", tone: "violet" }),
        mount(J3Chip, { id: "pl-chip-bright", label: "Bright", tone: "bright" }),
      ];
    }
    if (componentName === "J3Avatar") {
      // Analyst A33 (msg_e9a5e0202f3a): compare small (24 px) and medium (32 px); Alt tint is dropped per A15.
      return [
        mount(J3Avatar, { id: "pl-avatar-24", name: "AN", size: 24 }),
        mount(J3Avatar, { id: "pl-avatar-32", name: "AN", size: 32 }),
      ];
    }
    throw new Error(`parity-labels.ts renders J3Badge, J3Chip or J3Avatar, not ${componentName}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at" }, [
          h("div", { style: "display: grid; gap: 64px; justify-items: start; width: max-content" }, nodes()),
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
