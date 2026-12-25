import { createApp, h, nextTick } from "vue";
import UI, { J3Provider } from "../../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DosAndDonts,
  J3Pager,
} from "../../src/docs";
import { assertParityProps } from "./parity-guard";

// The kit side of the C6-02 v1.38 parity descriptions (tests/parity/j3docslayout.mjs,
// j3docsoutline.mjs, j3pager.mjs, j3apitable.mjs, j3dosanddonts.mjs, j3callout.mjs); no spec imports it.
export const parityInputs: readonly string[] = [];

const COMPONENTS = {
  J3DocsLayout,
  J3DocsOutline,
  J3Pager,
  J3ApiTable,
  J3DosAndDonts,
  J3Callout,
} as const;

type ComponentName = keyof typeof COMPONENTS;
type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props?: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (!(input.component in COMPONENTS)) {
    throw new Error(`parity-docs-kit.ts does not render ${input.component}`);
  }
  const name = input.component as ComponentName;
  const Component = COMPONENTS[name];
  const ids: Record<ComponentName, string> = {
    J3DocsLayout: "pk-docs-layout",
    J3DocsOutline: "pk-docs-outline",
    J3Pager: "pk-pager",
    J3ApiTable: "pk-api-table",
    J3DosAndDonts: "pk-dos-and-donts",
    J3Callout: "pk-callout",
  };
  const checkedProps = assertParityProps(name, {
    ...(input.props ?? {}),
    id: ids[name],
  });

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";

  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            // The v1.38 state-render host constrains the outline (reading.css).
            // Keep that page-specific size out of the reusable component.
            name === "J3DocsOutline"
              ? h("div", { style: "max-width: 220px; height: 152px; display: grid; grid-template-rows: minmax(0, 1fr)" }, [
                  h(Component as never, checkedProps as never),
                ])
              // v1.38's sample sits in an article, whose line height J3Pager inherits.
              : name === "J3Pager"
                ? h("div", { style: "display: contents; line-height: 1.6" }, [h(Component as never, checkedProps as never)])
                : h(Component as never, checkedProps as never),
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
