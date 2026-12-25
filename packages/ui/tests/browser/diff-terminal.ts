import { createApp, h } from "vue";
import UI, {
  J3DiffView,
  J3Provider,
  J3Terminal,
  type J3DiffLine,
  type J3TerminalLine,
  type J3TerminalTone,
} from "../../src/index";

const allTones: J3TerminalTone[] = [
  "user", "path", "branch", "dim", "skip", "sigil", "cmd", "hi",
  "add", "ok", "del", "fail", "err", "warn", "error",
  "key", "str", "num", "bool", "link",
  "bold", "italic", "underline", "inverse", "select", "strikethrough",
];

const splitLines: J3DiffLine[] = [
  { kind: "context", line: 12, text: "--tab-height: 24px;" },
  { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
  { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
  { kind: "remove", line: 14, text: "--scrollbar-zone: 12px;", mark: "12px" },
  { kind: "add", line: 14, text: "--scrollbar-zone: 16px;", mark: "16px" },
];

const scrollDiffLines: J3DiffLine[] = Array.from({ length: 24 }, (_, index) => ({
  kind: index % 4 === 0 ? "add" : index % 4 === 1 ? "remove" : index % 4 === 2 ? "change" : "context",
  line: index + 1,
  text: `const row_${index + 1} = ${index + 1};`,
  mark: index % 4 === 0 || index % 4 === 1 ? String(index + 1) : undefined,
}));

const sessionLines: J3TerminalLine[] = [
  { prompt: { user: "j3w1@workstation", path: "~/dev/theme", branch: "main ●2 ↑1" }, cmd: "pnpm test --run" },
  { parts: [" ", ["✓", "ok"], " diff-terminal.test.ts ", ["(9 tests)", "dim"]] },
  { parts: allTones.flatMap((tone, index) => (index ? [" ", [tone, tone] as const] : [[tone, tone] as const])) },
  { progress: 75, label: "Packing", detail: "1.4 s" },
  { blank: true },
  { level: "ok", text: "Loaded the preview" },
  { level: "warning", text: "One stale asset" },
  { level: "error", text: "Missing icon metadata" },
  { level: "info", text: "Checking build budgets" },
  ...Array.from({ length: 12 }, (_, index) => `output line ${index + 1} · verified`),
];

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "diff-terminal";
host.style.cssText = "padding: 16px; max-width: 960px; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; gap: 16px; min-width: 0" }, [
      h(J3DiffView, { id: "diff-added", lines: [{ kind: "add", line: 1, text: "const count = 1" }] }),
      h(J3DiffView, { id: "diff-removed", lines: [{ kind: "remove", line: 1, text: "const count = 2" }] }),
      h(J3DiffView, { id: "diff-changed", lines: [{ kind: "change", line: 1, text: "const count = 3" }] }),
      h(J3DiffView, { id: "diff-context", lines: [{ kind: "context", line: 12, text: "--tab-height: 24px;" }] }),
      h(J3DiffView, { id: "diff-split", split: true, lines: splitLines }),
      h(J3DiffView, { id: "diff-scroll", label: "Scrollable diff", style: "max-height: 120px", lines: scrollDiffLines }),
      h(J3DiffView, {
        id: "diff-long",
        label: "Long diff",
        lines: [{ kind: "add", line: 1, text: "const veryLongIdentifierWithoutSpaces = 'https://example.invalid/very/long/unbroken/path/segment/for/reflow/testing';" }],
      }),
      h(J3Terminal, { id: "term-running", lines: [{ text: "Running checks…" }], running: "Running checks" }),
      h(J3Provider, { motion: "reduce" }, () =>
        h(J3Terminal, { id: "term-running-reduced", lines: [{ text: "Running checks…" }], running: "Running checks" }),
      ),
      h(J3Terminal, { id: "term-exit-0", lines: [{ parts: [["✓ exit 0 · 1.2 s", "ok"]] }] }),
      h(J3Terminal, { id: "term-exit-1", lines: [{ parts: [["× exit 1 · failed", "error"]] }] }),
      h(J3Terminal, { id: "term-session", label: "Realistic session", lines: sessionLines, height: 160, cursor: true }),
    ]),
  ),
).use(UI).mount(host);
