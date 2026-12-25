import { createApp, defineComponent, h, nextTick, provide } from "vue";
import UI, { J3Button, J3ConfirmDialog, J3Dialog, J3Drawer, J3Provider, J3ShortcutsDialog, J3Text } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the C2-15, C2-16 and C2-17 v1.38 parity descriptions (tests/parity/j3dialog.mjs, j3confirmdialog.mjs,
// j3drawer.mjs and j3shortcutsdialog.mjs); no spec imports it. Mounts one of those components as an inline specimen (provide("j3-specimen", true), matching v1.38's Stage.vue) per state
// using validated props + declared fixture inputs, inside the same scroller and docs-stage container geometry (A15/A73.3).
export const parityInputs = ["body", "bodyKind", "cancelLabel", "confirmLabel", "confirmBusy", "stage"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs: {
    body?: string;
    bodyKind?: string;
    cancelLabel?: string;
    confirmLabel?: string;
    confirmBusy?: boolean;
    stage?: string;
  };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const component = { J3Dialog, J3ConfirmDialog, J3Drawer, J3ShortcutsDialog }[input.component];
  if (!component) {
    throw new Error(`parity-dialog-drawer.ts renders J3Dialog, J3ConfirmDialog, J3Drawer or J3ShortcutsDialog, not ${input.component}`);
  }
  const props = assertParityProps(input.component, input.props);
  const { body = "", bodyKind, cancelLabel, confirmLabel, confirmBusy = false, stage } = input.inputs ?? {};

  // Fixture-only layout CSS mirroring v1.38's .open-sample.drawer-stage.small container frame (A15 / A73.3 / A75).
  const isLeftDrawer = input.component === "J3Drawer" && props.side === "left";
  if (stage === "drawer-state") {
    const style = document.createElement("style");
    style.textContent = `
      #parity-at.parity-drawer-stage {
        box-sizing: border-box !important;
        display: flex !important;
        width: 200px !important;
        min-height: 96px !important;
        align-items: stretch !important;
        justify-content: ${isLeftDrawer ? "flex-start" : "flex-end"} !important;
        border: 1px solid var(--color-v5-line) !important;
        background: var(--color-v5-canvas) !important;
      }
      #parity-at.parity-drawer-stage > .j3-drawer.j3-dialog--inline {
        width: 120px !important;
        height: auto !important;
        display: flex !important;
      }
      #parity-at.parity-drawer-stage > .j3-drawer.j3-dialog--inline > .j3-dialog-content {
        flex: 1 1 auto !important;
        max-height: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  const SpecimenHost = defineComponent({
    setup() {
      provide("j3-specimen", true);
      const defaultSlot = () =>
        bodyKind === "small" ? h(J3Text, { kind: "small", text: body }) : body;
      const footerSlot = cancelLabel || confirmLabel
        ? () => [
            cancelLabel ? h(J3Button, { disabled: Boolean(confirmBusy) }, () => cancelLabel) : null,
            confirmLabel ? h(J3Button, { variant: "primary", loading: Boolean(confirmBusy) }, () => confirmLabel) : null,
          ]
        : undefined;
      // J3ConfirmDialog and J3ShortcutsDialog draw their own body and footer from their props.
      const slots = component === J3ConfirmDialog || component === J3ShortcutsDialog ? {}
        : footerSlot ? { default: defaultSlot, footer: footerSlot } : { default: defaultSlot };
      return () => h(component as typeof J3Dialog, props, slots);
    },
  });

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at", class: stage === "drawer-state" ? "parity-drawer-stage" : undefined }, [
            h(SpecimenHost),
          ]),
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
    Object.assign(content.style, {
      width: `${Math.max(0, box.left + box.width, Number.isFinite(box.scrollWidth) ? box.scrollWidth! : 0)}px`,
      height: `${Math.max(0, box.top + box.height, Number.isFinite(box.scrollHeight) ? box.scrollHeight! : 0)}px`,
    });
    const holder = document.getElementById("parity-at")!;
    const measuredWidth = typeof input.width === "number" ? input.width : null;
    if (stage === "drawer-state") {
      holder.style.cssText = "position: absolute; transition: none";
    } else if (stage === "dialog-state") {
      const capped = measuredWidth != null ? Math.min(measuredWidth, 300) : 300;
      holder.style.cssText = `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${capped}px; transition: none`;
    } else {
      holder.style.cssText = measuredWidth != null
        ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${measuredWidth}px; transition: none`
        : "position: absolute; display: flex; align-items: flex-start; transition: none";
    }
    const stageOffsetX = stage === "drawer-state" ? (isLeftDrawer ? 1 : 79) : 0;
    const stageOffsetY = stage === "drawer-state" ? 1 : 0;
    holder.dataset.x = String(input.at.x - box.x + box.left - stageOffsetX);
    holder.dataset.y = String(input.at.y - box.y + box.top - stageOffsetY);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
