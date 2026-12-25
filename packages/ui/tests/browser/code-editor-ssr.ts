import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3CodeEditor, J3EditorSearch, J3Provider } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-code-editor-wrap", style: "display: grid; gap: 12px" }, [
          h(J3CodeEditor, {
            id: "ssr-ce-editable",
            label: "clamp.ts",
            language: "ts",
            rows: 4,
            activeLine: 2,
            markers: { 2: "warning", 3: "error" },
            modelValue: "export function clamp(n: number) {\n  return n;\n  return missing;\n}",
          }),
          h(J3CodeEditor, {
            id: "ssr-ce-readonly",
            label: "Source",
            language: "js",
            rows: 2,
            readonly: true,
            modelValue: "// read-only view\nconst x = 42;",
          }),
          h(J3EditorSearch, {
            id: "ssr-es-found",
            modelValue: "radius",
            count: 12,
            index: 2,
            modes: ["Aa"],
            replaceOpen: true,
            replaceText: "border-radius",
          }),
          h(J3EditorSearch, {
            id: "ssr-es-zero",
            modelValue: "nothing",
            count: 0,
            index: 0,
            modes: [],
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "code-editor-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
