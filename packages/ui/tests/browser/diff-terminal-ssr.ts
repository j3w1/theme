import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DiffView, J3Provider, J3Terminal } from "../../src/index";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };

const App = {
  setup() {
    return () =>
      h(J3Provider, null, () =>
        h("div", { id: "ssr-diff-terminal-wrap", style: "display: grid; gap: 12px" }, [
          h(J3DiffView, {
            id: "ssr-diff-unified",
            lines: [
              { kind: "context", line: 12, text: "--tab-height: 24px;" },
              { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
              { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
            ],
          }),
          h(J3DiffView, {
            id: "ssr-diff-split",
            split: true,
            lines: [
              { kind: "remove", line: 1, text: "workers = 2", mark: "2" },
              { kind: "add", line: 1, text: "workers = 4", mark: "4" },
            ],
          }),
          h(J3Terminal, {
            id: "ssr-term-running",
            lines: [{ text: "Running checks…" }],
            running: "Running checks",
          }),
          h(J3Terminal, {
            id: "ssr-term-exit",
            cursor: true,
            lines: [
              { prompt: { branch: "main" }, cmd: "pnpm test" },
              { parts: [["✓ exit 0 · 1.2 s", "ok"]] },
            ],
          }),
        ]),
      );
  },
};

const host = document.body.appendChild(document.createElement("section"));
host.id = "diff-terminal-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
