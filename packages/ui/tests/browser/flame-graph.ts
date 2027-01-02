import { createApp, h } from "vue";
import "../../src/styles/index.css";
import { J3FlameGraph, J3Provider, type J3FlameGraphItem } from "../../src/index";

declare global {
  interface Window {
    flameGraphEvents?: {
      selected: string[];
      zoomed: (string | null)[];
      retried: number;
    };
  }
}

const events = { selected: [] as string[], zoomed: [] as (string | null)[], retried: 0 };
window.flameGraphEvents = events;

const sampleSpans: J3FlameGraphItem[] = [
  { id: "run", label: "Deliver #1182", worker: "coordinator", start: 0, end: 12400, state: "ok", detail: "Full run" },
  { id: "scout", parentId: "run", label: "Inspect records", worker: "scout-fast", start: 200, end: 2400, state: "ok" },
  { id: "build", parentId: "run", label: "Implement component", worker: "build-fast", start: 2500, end: 8900, state: "ok" },
  { id: "write", parentId: "build", label: "Write Vue & CSS", worker: "build-fast", start: 2700, end: 6800, state: "ok" },
  { id: "gen", parentId: "build", label: "Regenerate exports", worker: "build-fast", start: 6900, end: 8700, state: "merged" },
  { id: "review", parentId: "run", label: "Independent review", worker: "review-fast", start: 9100, end: 12200, state: "review" },
  { id: "ci", parentId: "run", label: "Hosted CI checks", worker: "github-ci", start: 11200, end: null, state: "working", detail: "In progress" },
  { id: "merge", parentId: "run", label: "Merge gate", worker: "coordinator", start: null, end: null, state: "queued" },
];

const statusSpans: J3FlameGraphItem[] = [
  { id: "s-ok", label: "Done", start: 0, end: 2000, state: "ok" },
  { id: "s-work", label: "Working", start: 2000, end: 4000, state: "working" },
  { id: "s-attn", label: "Needs you", start: 4000, end: 6000, state: "needs-you" },
  { id: "s-merged", label: "Merged", start: 6000, end: 8000, state: "merged" },
  { id: "s-review", label: "Review", start: 8000, end: 10000, state: "review" },
  { id: "s-fail", label: "Failed", start: 10000, end: 12000, state: "failed" },
];

const root = document.getElementById("app")!;
createApp({
  render() {
    return h(J3Provider, null, () =>
      h("main", { id: "flame-graph-harness", style: { padding: "16px", display: "grid", gap: "24px" } }, [
        h("h1", { style: { margin: 0, fontSize: "14px" } }, "J3FlameGraph browser harness"),
        h(J3FlameGraph, {
          id: "fg-populated",
          label: "Run time breakdown",
          items: sampleSpans,
          onSelect: (item: J3FlameGraphItem) => events.selected.push(item.id ?? item.label ?? ""),
          onZoom: (item: J3FlameGraphItem | null) => events.zoomed.push(item ? (item.id ?? item.label ?? "") : null),
        }),
        h(J3FlameGraph, {
          id: "fg-statuses",
          label: "Status tones",
          items: statusSpans,
        }),
        h(J3FlameGraph, {
          id: "fg-loading",
          label: "Loading run",
          loading: true,
        }),
        h(J3FlameGraph, {
          id: "fg-empty",
          label: "Empty run",
          items: [],
        }),
        h(J3FlameGraph, {
          id: "fg-error",
          label: "Errored run",
          error: "Could not load run timings.",
          onRetry: () => {
            events.retried += 1;
          },
        }),
      ]),
    );
  },
}).mount(root);
