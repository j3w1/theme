import { createApp, h, nextTick } from "vue";
import UI, { J3Code, J3Provider, type J3CodeTab } from "../../src/index";
import { highlightCode } from "../../src/code";

// The kit side of the C6-01 v1.38 parity description (tests/parity/j3code.mjs); no spec imports it.
// Rebuilds the v1.38 J3Code specimens in their own context (A15) and declares no custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

const rows = ["Arequipa", "Lima", "Cusco", "Piura", "Tacna", "Iquitos", "Trujillo", "Chiclayo"].map((city, i) => ({
  id: "R" + (14 + i),
  city,
  boxes: [18, 6, 25, 12, 4, 16, 9, 21][i],
}));

const tabs: J3CodeTab[] = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from 'vue'
import { J3Status } from '@j3w1/ui'

// Count parcels ready for pickup
const count = ref(18)
function collect(boxes: number) {
  count.value -= boxes
}`,
    highlights: [5, 6],
  },
  {
    label: "Template",
    lang: "vue",
    text: '<section class="pickup">\n  <J3Status state="ok" label="Ready" :count="count"/>\n  <button @click="collect(1)" :disabled="!count">Collect</button>\n</section>',
  },
  {
    label: "Style",
    lang: "css",
    text: ".pickup {\n  display: flex;\n  align-items: center;\n  gap: var(--gap);\n}",
  },
];

const longCode =
  "export const routes = [\n" +
  rows.map((r) => `  {\n    id: '${r.id}', city: '${r.city}', boxes: ${r.boxes}\n  }`).join(",\n") +
  "\n]";

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};
const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3Code") {
    throw new Error(`parity-code.ts renders J3Code, not ${input.component}`);
  }

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [
            h("div", { style: "display: grid; gap: 64px; grid-template-columns: minmax(0, 1fr); width: 100%" }, [
              h(J3Code, { id: "pc-code-tabs", lang: "vue", language: "Vue", label: "Pickup.vue", tabs, lineNumbers: true }),
              h(J3Code, { id: "pc-code-rest", lang: "json", language: "JSON", label: "pickup.json", text: '{ "order": "R22", "boxes": [4, 8] }' }),
              h(J3Code, { id: "pc-code-folded", lang: "ts", language: "TypeScript", label: "routes.ts", text: longCode, lineNumbers: true, highlights: [3, 6] }),
            ]),
          ]),
        ]),
      ]),
    ]),
  ).use(UI).mount(target);

  void (async () => {
    await Promise.all([highlightCode("const x = 1", "ts"), highlightCode('{"a":1}', "json")]);
    await nextTick();
    for (let i = 0; i < 40; i += 1) {
      const highlighted = target.querySelectorAll(".j3-code .j3-code-line span[style]").length;
      if (highlighted > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    await nextTick();
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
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
  })();
}
