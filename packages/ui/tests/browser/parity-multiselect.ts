import { createApp, h, nextTick } from "vue";
import UI, { J3Multiselect, J3Provider } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// Kit side of J3Multiselect's v1.38 parity description (tests/parity/j3multiselect.mjs); no spec imports it. It mounts
// and places the closed field exactly as parity.ts does. With the openList input it presses the real trigger and moves
// the field until its open list, not its root, sits at input.at.
export const parityInputs = ["openList"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string; props: Record<string, unknown>; inputs: { openList?: boolean }; at: { x: number; y: number }; scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput: ParityInput }).parityInput;
if (input.component !== "J3Multiselect") throw new Error(`parity-multiselect.ts mounts J3Multiselect, not ${input.component}`);
const props = assertParityProps(input.component, input.props);

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "parity";
target.style.cssText = "position: fixed; inset: 0; margin: 0";
createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
  h("div", { id: "parity-scroller" }, [
    h("div", { id: "parity-content" }, [
      h("div", { id: "parity-at" }, [h(J3Multiselect, props)]),
    ]),
  ]),
])).use(UI).mount(target);

// Geometry is set from exact numbers after mount; the tool corrects the holder from data-x and data-y, never from
// the style text, which Chromium serialises to six significant digits (460.203125 px reads back as 460.203px).
const frames = () => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));

void nextTick(async () => {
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
  holder.style.cssText = typeof input.width === "number" ?
    `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px` :
    "position: absolute; display: flex; align-items: flex-start";
  holder.dataset.x = String(input.at.x - box.x + box.left);
  holder.dataset.y = String(input.at.y - box.y + box.top);
  holder.style.left = `${holder.dataset.x}px`;
  holder.style.top = `${holder.dataset.y}px`;
  scroller.scrollTop = box.top;
  scroller.scrollLeft = box.left;
  if (input.inputs.openList) {
    target.querySelector<HTMLButtonElement>(".j3-multiselect-trigger")!.click();
    await frames();
    const panel = target.querySelector<HTMLElement>(".j3-popover-panel")!;
    if (!panel.hasAttribute("data-sheet")) {
      holder.style.transition = "none";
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
          holder.dataset.x = String(Number(holder.dataset.x) + input.at.x - now.x);
          holder.dataset.y = String(Number(holder.dataset.y) + input.at.y - now.y);
          holder.style.left = `${holder.dataset.x}px`;
          holder.style.top = `${holder.dataset.y}px`;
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
