import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3SettingsPanel, J3Switch, type J3SettingsPanelProps } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the C6-08 v1.38 parity description (tests/parity/j3settingspanel.mjs); no spec imports it.
export const parityInputs: readonly string[] = ["switchLabel", "switchOn"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props?: Partial<J3SettingsPanelProps>;
  inputs?: { switchLabel?: string; switchOn?: boolean };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3SettingsPanel") {
    throw new Error(`parity-settings-panel.ts renders J3SettingsPanel, not ${input.component}`);
  }
  const checkedProps = assertParityProps("J3SettingsPanel", {
    ...(input.props ?? {}),
    id: "ps-panel",
  }) as unknown as J3SettingsPanelProps & { id: string };

  const { switchLabel, switchOn } = input.inputs ?? {};

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h(J3SettingsPanel, checkedProps, {
              default: () => h(J3Switch, { label: switchLabel, modelValue: Boolean(switchOn) }),
            }),
          ]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void (async () => {
    await nextTick();
    await nextTick();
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
      ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px; transition-property: none`
      : "position: absolute; display: flex; align-items: flex-start; transition-property: none";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  })();
}
