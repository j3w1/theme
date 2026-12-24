import { createApp, h, nextTick } from "vue";
import UI, { J3Provider, J3WorkspaceSwitcher } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of J3WorkspaceSwitcher's v1.38 parity description (tests/parity/j3workspaceswitcher.mjs); no spec imports it.
// The closed states place the switcher at input.at, as parity.ts does. With the open input the fixture presses the real
// trigger and moves the switcher until its open list, not its root, sits at input.at.
export const parityInputs = ["open"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string; props: Record<string, unknown>; inputs: { open?: boolean }; at: { x: number; y: number };
  scroller: Box | null; width?: number | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3WorkspaceSwitcher") throw new Error(`parity-workspace-switcher.ts mounts J3WorkspaceSwitcher, not ${input.component}`);
const props = assertParityProps(input.component, input.props);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [h("div", { id: "parity-at" }, [h(J3WorkspaceSwitcher, props)])]),
  ]),
])).use(UI).mount(target);

const frames = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));

void nextTick(async () => {
  const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
  const scroller = document.getElementById("parity-scroller")!;
  scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
  Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
  const content = document.getElementById("parity-content")!;
  content.style.cssText = "position: relative";
  Object.assign(content.style, {
    width: `${Math.max(0, box.left + box.width, box.scrollWidth ?? 0)}px`,
    height: `${Math.max(0, box.top + box.height, box.scrollHeight ?? 0)}px`,
  });
  const holder = document.getElementById("parity-at")!;
  holder.style.cssText = "position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; transition: none";
  if (typeof input.width === "number") holder.style.width = `${input.width}px`;
  const place = (x: number, y: number) => {
    holder.dataset.x = String(x);
    holder.dataset.y = String(y);
    holder.style.left = `${x}px`;
    holder.style.top = `${y}px`;
  };
  place(input.at.x - box.x + box.left, input.at.y - box.y + box.top);
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  if (input.inputs.open) {
    target.querySelector<HTMLButtonElement>(".j3-select-trigger")!.click();
    await frames();
    const panel = target.querySelector<HTMLElement>(".j3-popover-panel")!;
    if (!panel.hasAttribute("data-sheet")) {
      // The tool gives every element a 0.01 ms transition, so a moved panel would still report its old place.
      panel.style.transition = "none";
      // The tool sets the text scale once this is ready, which moves and resizes the field. A list already at input.at
      // can still be placed against the field's old box, and the field shows in the crop margin. So on every frame the
      // list first follows the field as it is now, and only then is it measured.
      const follow = () => window.dispatchEvent(new Event("resize"));
      // Chromium can keep pixels it rastered while the field was on its way, at another fraction of a pixel. Once the
      // list is in place, the field and list are laid out afresh, within one frame, so both are drawn where they rest.
      let moved = true;
      const redraw = () => {
        const { display } = holder.style;
        holder.style.display = "none";
        void holder.offsetHeight;
        holder.style.display = display;
      };
      const align = () => {
        follow();
        const now = panel.getBoundingClientRect();
        if (Math.abs(now.x - input.at.x) > 1e-3 || Math.abs(now.y - input.at.y) > 1e-3) {
          place(Number(holder.dataset.x) + input.at.x - now.x, Number(holder.dataset.y) + input.at.y - now.y);
          follow();
          moved = true;
        } else if (moved) {
          moved = false;
          redraw();
          follow();
        }
        requestAnimationFrame(align);
      };
      align();
      await frames();
    }
    // A script opened the list, so clear the keyboard focus look; the tool blurs v1.38's list too.
    (document.activeElement as HTMLElement | null)?.blur();
  }
  target.dataset.parityReady = "true";
});
