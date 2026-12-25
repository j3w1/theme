import { createApp, h, ref } from "vue";
import UI, {
  J3CodeEditor,
  J3EditorSearch,
  J3Provider,
  type J3CodeEditorMarkers,
  type J3EditorSearchMode,
} from "../../src/index";

const sample = [
  "export function clamp(n: number, lo: number, hi: number) {",
  "  const val = Math.min(hi, Math.max(lo, n))",
  "  if (Number.isNaN(val)) return lo  // warning",
  "  return unknownSym  // error",
  "  // info hint · indent guide",
  "}",
].join("\n");

const markers: J3CodeEditorMarkers = {
  3: "warning",
  4: "error",
  5: "info",
};

const longLine = "export const veryLongIdentifierForHorizontalScrollAndReflowTesting = 'https://example.invalid/very/long/segment/without/spaces/to/test/reflow';";
const tallDoc = Array.from({ length: 30 }, (_, i) => {
  const n = i + 1;
  if (n === 2) return "const needleTop = 'needle';";
  if (n === 26) return "const needleBottom = 'needle';";
  return `const fillerLine${n} = ${n};`;
}).join("\n");
const tallWrappedLine = `const header = 1;\nwrapStartHit ${"wrappedSegmentToken ".repeat(140)}wrapEndHit`;
const wideHorizLine = `startHit\t\t日本語表示確認テキスト\t${"漢字テスト項目・".repeat(45)}horizNeedle trailingPaddingAfterNeedleForScrollRoom`;

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "code-editor-fixture";
host.style.cssText = "padding: 16px; max-width: 960px; box-sizing: border-box";

createApp({
  setup() {
    const editableSource = ref(sample);
    const savedCount = ref(0);
    const lastSaved = ref("");
    const searchQuery = ref("radius");
    const searchModes = ref<J3EditorSearchMode[]>(["Aa"]);
    const searchIndex = ref(2);
    const searchReplace = ref("border-radius");

    return () =>
      h(J3Provider, null, () =>
        h("div", { style: "display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0" }, [
          h(J3CodeEditor, {
            id: "ce-editable",
            label: "clamp.ts",
            language: "ts",
            rows: 6,
            activeLine: 2,
            markers,
            modelValue: editableSource.value,
            "onUpdate:modelValue": (value: string) => { editableSource.value = value; },
            onSave: (value: string) => { savedCount.value += 1; lastSaved.value = value; },
          }),
          h("output", { id: "ce-save-status" }, `${savedCount.value}:${lastSaved.value.length}`),
          h(J3CodeEditor, {
            id: "ce-readonly",
            label: "Source",
            language: "js",
            rows: 2,
            readonly: true,
            modelValue: "// read-only view\nconst x = 42;",
          }),
          h(J3CodeEditor, {
            id: "ce-disabled",
            label: "Locked",
            language: "js",
            rows: 2,
            disabled: true,
            modelValue: "const locked = true;",
          }),
          h(J3CodeEditor, {
            id: "ce-long",
            label: "long.ts",
            language: "ts",
            rows: 3,
            modelValue: longLine,
          }),
          h(J3CodeEditor, {
            id: "ce-wrapped",
            label: "wrapped.ts",
            language: "ts",
            rows: 3,
            wrap: true,
            modelValue: longLine,
          }),
          h(J3CodeEditor, {
            id: "ce-tall",
            label: "tall.ts",
            language: "ts",
            rows: 4,
            modelValue: tallDoc,
          }),
          h(J3CodeEditor, {
            id: "ce-tall-wrap",
            label: "tall-wrap.ts",
            language: "text",
            rows: 3,
            wrap: true,
            modelValue: tallWrappedLine,
          }),
          h(J3CodeEditor, {
            id: "ce-wide-horiz",
            label: "wide-horiz.ts",
            language: "text",
            rows: 3,
            wrap: false,
            modelValue: wideHorizLine,
          }),
          h(J3EditorSearch, {
            id: "es-found",
            modelValue: searchQuery.value,
            "onUpdate:modelValue": (value: string) => { searchQuery.value = value; },
            count: searchQuery.value ? 12 : 0,
            index: searchIndex.value,
            modes: searchModes.value,
            onOptions: (modes: J3EditorSearchMode[]) => { searchModes.value = modes; },
            onNext: () => { searchIndex.value = (searchIndex.value + 1) % 12; },
            onPrevious: () => { searchIndex.value = (searchIndex.value + 11) % 12; },
          }),
          h(J3EditorSearch, {
            id: "es-replace",
            modelValue: "radius",
            replaceText: searchReplace.value,
            "onUpdate:replaceText": (value: string) => { searchReplace.value = value; },
            replaceOpen: true,
            count: 12,
            index: 2,
            modes: ["Aa"],
          }),
          h(J3EditorSearch, {
            id: "es-zero",
            modelValue: "nothing",
            count: 0,
            index: 0,
            modes: [],
          }),
        ]),
      );
  },
}).use(UI).mount(host);
