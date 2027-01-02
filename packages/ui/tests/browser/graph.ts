import { createApp, h, ref } from "vue";
import UI, {
  J3Graph,
  J3NodeChip,
  J3Provider,
  J3Status,
  type J3GraphGroup,
  type J3GraphLink,
  type J3GraphMethods,
  type J3GraphNode,
} from "../../src/index";

const makeFleetWorkers = (prefix: string, count: number): J3GraphNode[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-w${i + 1}`,
    label: `Worker ${prefix}-${i + 1}`,
    role: i % 2 === 0 ? "builder" : "reviewer",
    color: i % 2 === 0 ? "green" : "violet",
    state: i === 0 ? "working" : "ok",
    meta: `Task ${i + 1}`,
    ...(i === 0 ? { context: 31, tokens: "9.4k" } : {}),
  }));

const fleetMapNodes: readonly J3GraphNode[] = [
  { id: "ld-theme", label: "theme lead", role: "lead", color: "accent", state: "working", meta: "Coordinating UI fleet · #1177", context: 38, tokens: "41.2k", x: 492, y: 12, width: 276 },
  { id: "co-1177", label: "#1177 Fleet map", role: "orchestrator", color: "gold", state: "working", meta: "Building top-down fleet view", context: 44, tokens: "18.6k", x: 16, y: 120, width: 292, children: makeFleetWorkers("co-1177", 8) },
  { id: "co-1182", label: "#1182 Flame graph", role: "orchestrator", color: "violet", state: "working", meta: "Sampling worker span timings", context: 29, tokens: "11.4k", x: 328, y: 120, width: 292, children: makeFleetWorkers("co-1182", 6) },
  { id: "co-1183", label: "#1183 Handoff view", role: "orchestrator", color: "green", state: "review", meta: "Reviewing payload diff cards", x: 640, y: 120, width: 292, children: makeFleetWorkers("co-1183", 6) },
  { id: "co-1185", label: "#1185 Mobile zoom", role: "orchestrator", color: "bright", state: "queued", meta: "Queued behind fleet merge", x: 952, y: 120, width: 292, children: makeFleetWorkers("co-1185", 5) },
];

const fleetMapLinks: readonly J3GraphLink[] = [
  { id: "handoff-1177", from: "ld-theme", to: "co-1177" },
  { id: "handoff-1182", from: "ld-theme", to: "co-1182" },
  { id: "handoff-1183", from: "ld-theme", to: "co-1183" },
  { id: "handoff-1185", from: "ld-theme", to: "co-1185" },
];

const groupedNodes: J3GraphNode[] = [
  { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", time: "14:15", counts: "2 open", x: 0, y: 20 },
  { id: "review", label: "Verifier", role: "Scout", model: "Neon", state: "review", time: "14:18", counts: "4 checks", x: 330, y: 20 },
  { id: "docs", label: "Docs", role: "Designer", model: "Astra", state: "queued", time: "14:20", counts: "1 revision", x: 330, y: 226 },
];

const teams: J3GraphGroup[] = [
  { id: "lead", label: "Routing", nodes: ["plan"] },
  { id: "work", label: "Workspace", nodes: ["review"] },
  { id: "design", label: "Documentation", parent: "work", nodes: ["docs"] },
];

const groupedLinks: J3GraphLink[] = [
  { id: "review", from: "plan", to: "review", label: "Review" },
  { id: "publish", from: "review", to: "docs", label: "Check" },
  { id: "draft", from: "plan", to: "docs", label: "Draft", pulse: true },
];

const selected = ref<string | number>("plan");
const chipSelected = ref(false);
const graphApi = ref<J3GraphMethods | null>(null);
const reducedGraphApi = ref<J3GraphMethods | null>(null);
const trunkGraphApi = ref<J3GraphMethods | null>(null);
const fleetGraphApi = ref<J3GraphMethods | null>(null);
const fleetSelected = ref<string | number>("co-1177");
const trunkFolded = ref(false);
const trunkSelected = ref<string | number>("t5");

const trunkCardW = 160;
const trunkGapX = 20;
const trunkTotalW = 30 * trunkCardW + 29 * trunkGapX;
const trunkParentNode: J3GraphNode = {
  id: "trunk-root",
  label: "Director",
  state: "working",
  x: (trunkTotalW - trunkCardW) / 2,
  y: 12,
  width: trunkCardW,
};
const trunkAnchorNode: J3GraphNode = {
  id: "trunk-anchor",
  label: "Concierge",
  state: "idle",
  x: (trunkTotalW - trunkCardW) / 2 + trunkCardW + 24,
  y: 12,
  width: trunkCardW,
};
const trunkChildren: J3GraphNode[] = Array.from({ length: 30 }, (_, i) => ({
  id: `t${i}`,
  label: `Card ${i + 1}`,
  state: i % 3 === 0 ? "working" : "ok",
  x: i * (trunkCardW + trunkGapX),
  y: 120,
  width: trunkCardW,
}));
const trunkChildLinks: J3GraphLink[] = trunkChildren.map((c, i) => ({
  id: `tl${i}`,
  from: "trunk-root",
  to: c.id!,
}));

(window as unknown as {
  __graphApi?: () => J3GraphMethods | null;
  __reducedGraphApi?: () => J3GraphMethods | null;
  __trunkGraphApi?: () => J3GraphMethods | null;
  __fleetGraphApi?: () => J3GraphMethods | null;
  __setTrunkFolded?: (folded: boolean) => void;
}).__graphApi = () => graphApi.value;
(window as unknown as { __reducedGraphApi?: () => J3GraphMethods | null }).__reducedGraphApi = () => reducedGraphApi.value;
(window as unknown as { __trunkGraphApi?: () => J3GraphMethods | null }).__trunkGraphApi = () => trunkGraphApi.value;
(window as unknown as { __fleetGraphApi?: () => J3GraphMethods | null }).__fleetGraphApi = () => fleetGraphApi.value;
(window as unknown as { __setTrunkFolded?: (folded: boolean) => void }).__setTrunkFolded = (folded: boolean) => {
  trunkFolded.value = folded;
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "graph-fixture";
host.style.cssText = "padding: 16px; display: grid; gap: 24px; max-width: 100%; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () => [
    h("div", { id: "graph-main" }, [
      h(
        J3Graph,
        {
          ref: graphApi,
          label: "Review handoffs",
          nodes: groupedNodes,
          groups: teams,
          links: groupedLinks,
          modelValue: selected.value,
          "onUpdate:modelValue": (v: string | number) => {
            selected.value = v;
          },
          legend: [{ state: "working" }, { state: "ok" }],
          height: 360,
        },
        {
          title: ({ node }: { node: J3GraphNode }) => node.label,
          time: ({ node }: { node: J3GraphNode }) => node.time,
          meta: ({ node }: { node: J3GraphNode }) => `${node.model} · ${node.role}`,
          counts: ({ node }: { node: J3GraphNode }) => node.counts,
        },
      ),
    ]),
    h("div", { id: "graph-reduced" }, [
      h(J3Provider, { motion: "reduce" }, () =>
        h(J3Graph, {
          ref: reducedGraphApi,
          label: "Reduced motion map",
          nodes: groupedNodes,
          links: groupedLinks,
          height: 260,
        }),
      ),
    ]),
    h("div", { id: "graph-static" }, [
      h(J3Graph, {
        label: "Static compact map",
        layout: "fixed",
        density: "compact",
        controls: false,
        nodes: [
          {
            id: "a",
            label: "Director",
            meta: "very-long-unbroken-clipped-metadata-segment-for-tooltip-check",
            state: "working",
            x: 10,
            y: 20,
            width: 200,
            color: "accent",
          },
          { id: "b", label: "Scout", role: "scout", state: "ok", x: 250, y: 20, width: 200, color: "line" },
        ],
        links: [{ id: "ab", from: "a", to: "b", label: "Dispatch" }],
        groups: [{ id: "g1", label: "Team", nodes: ["a", "b"], color: "green" }],
        legend: [{ label: "Assignment", color: "bright" }, { label: "Review", color: "violet" }],
        height: 200,
      }),
    ]),
    h("div", { id: "graph-trunk-30" }, [
      h(J3Graph, {
        ref: trunkGraphApi,
        label: "Shared trunk 30 cards",
        density: "compact",
        layout: "fixed",
        modelValue: trunkSelected.value,
        "onUpdate:modelValue": (v: string | number) => {
          trunkSelected.value = v;
        },
        nodes: trunkFolded.value ? [trunkParentNode, trunkAnchorNode] : [trunkParentNode, trunkAnchorNode, ...trunkChildren],
        links: trunkFolded.value ? [] : trunkChildLinks,
        height: 260,
      }),
    ]),
    h("div", { id: "graph-fleet-30" }, [
      h(J3Graph, {
        ref: fleetGraphApi,
        label: "Agents fleet map",
        density: "compact",
        layout: "fixed",
        modelValue: fleetSelected.value,
        "onUpdate:modelValue": (v: string | number) => {
          fleetSelected.value = v;
        },
        nodes: fleetMapNodes,
        links: fleetMapLinks,
        height: 460,
      }),
    ]),
    h("div", { id: "chip-standalone" }, [
      h(
        J3NodeChip,
        {
          id: "chip-compact",
          density: "compact",
          state: "working",
          selected: chipSelected.value,
          onSelect: () => {
            chipSelected.value = !chipSelected.value;
          },
        },
        {
          title: () => "Documentation reviewer",
          state: () => h(J3Status, { state: "working" }),
          time: () => "14:15",
          meta: () => "Local preview · high",
          counts: () => "2 requests · 4 checks",
        },
      ),
      h(J3NodeChip, {
        id: "chip-default",
        label: "Verifier",
        role: "Scout",
        model: "Neon",
        state: "review",
        time: "14:18",
        counts: "4 checks",
        color: "green",
      }),
      h(J3NodeChip, {
        id: "chip-weak",
        label: "Quiet node",
        state: "idle",
        color: "line",
      }),
      h(J3NodeChip, {
        id: "chip-compact-long",
        density: "compact",
        label: "StandaloneLongTitleTokenWithoutSpacesForWrapping",
        meta: "unbroken_long_metadata_identifier_exceeding_320px_width",
        time: "2026-12-21T14:18:59.999999999",
        counts: "999999999999999_unbroken_count_summary_items",
        state: "working",
      }),
    ]),
  ]),
)
  .use(UI)
  .mount(host);
