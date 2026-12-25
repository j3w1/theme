import { createApp, h, nextTick, type Component } from "vue";
import UI, { J3CodeEditor, J3EditorSearch, J3Provider } from "../../src/index";
import { highlightCode } from "../../src/code";
import { assertParityProps } from "./parity-guard";

// Kit side of the C6-05 v1.38 parity descriptions (tests/parity/{j3codeeditor,j3editorsearch}.mjs).
export const parityInputs: readonly string[] = [];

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
  const componentName = input.component;
  const baseProps = assertParityProps(componentName, input.props ?? {});
  const mount = (comp: Component, specimenProps: Record<string, unknown>) =>
    h(comp, assertParityProps(componentName, { ...baseProps, ...specimenProps }));

  const nodes = () => {
    if (componentName === "J3CodeEditor") {
      return [
        mount(J3CodeEditor, {
          id: "pc-ce-editable",
          language: "js",
          label: "Source",
          rows: 2,
          readonly: false,
          activeLine: 1,
          modelValue: "const x = 42;",
        }),
        mount(J3CodeEditor, {
          id: "pc-ce-readonly",
          language: "js",
          label: "Source",
          rows: 2,
          readonly: true,
          modelValue: "// read-only view\nconst x = 42;",
        }),
      ];
    }
    if (componentName === "J3EditorSearch") {
      return [
        mount(J3EditorSearch, {
          id: "pc-es-matches",
          modelValue: "radius",
          count: 12,
          index: 2,
          modes: ["Aa"],
        }),
        mount(J3EditorSearch, {
          id: "pc-es-zero",
          modelValue: "nothing",
          count: 0,
          index: 2,
          modes: [],
        }),
        mount(J3EditorSearch, {
          id: "pc-es-replace",
          modelValue: "radius",
          replaceText: "border-radius",
          replaceOpen: true,
          count: 12,
          index: 2,
          modes: ["Aa"],
        }),
      ];
    }
    throw new Error(`parity-code-editor.ts renders J3CodeEditor or J3EditorSearch, not ${componentName}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  if (componentName === "J3EditorSearch" && !document.getElementById("parity-es-state-grid")) {
    // Analyst A73 (A15): v1.38 #states .state-grid narrows the find field to 72 px (docs-site-v1.38.html:6145-6146).
    // Apply the same page layout rule strictly to the #states zero specimen in the fixture, never in the component.
    const style = document.createElement("style");
    style.id = "parity-es-state-grid";
    style.textContent =
      "#pc-es-zero .j3-editor-search-row > .j3-editor-search-field { min-width: 0; width: 72px; flex: none; }\n" +
      "#pc-es-zero .j3-editor-search-row > .j3-editor-search-field > .j3-text-field-box { width: 100%; min-width: 0; }\n" +
      "#pc-es-zero .j3-editor-search-row > .j3-editor-search-field .j3-text-field-input { width: 100%; flex: 1 1 0; }";
    document.head.appendChild(style);
  }
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h("div", { style: "display: grid; gap: 64px; grid-template-columns: minmax(0, 1fr); width: 100%" }, nodes()),
          ]),
        ]),
      ]),
    ]),
  ).use(UI).mount(target);

  void (async () => {
    if (componentName === "J3CodeEditor") {
      const warmed = await highlightCode("const x = 42;", "js");
      if (warmed.fallback) {
        throw new Error("parity-code-editor.ts: Shiki failed to highlight js");
      }
      await nextTick();
      let ready = false;
      for (let i = 0; i < 80; i += 1) {
        const editableTokens = target.querySelectorAll("#pc-ce-editable .j3-code-editor-code-text span[style]").length;
        const readonlyTokens = target.querySelectorAll("#pc-ce-readonly .j3-code-editor-code-text span[style]").length;
        if (editableTokens > 0 && readonlyTokens > 0) {
          ready = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      if (!ready) {
        throw new Error("parity-code-editor.ts: timed out waiting for Shiki tokens on J3CodeEditor specimens");
      }
    } else {
      await nextTick();
    }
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
