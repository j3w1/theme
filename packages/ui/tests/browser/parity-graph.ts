import { createApp, h, nextTick } from "vue";
import UI, {
  J3Graph,
  J3NodeChip,
  J3Provider,
  J3Status,
  type J3GraphGroup,
  type J3GraphLegendItem,
  type J3GraphLink,
  type J3GraphNode,
} from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of the C3-13 v1.38 parity descriptions (tests/parity/{j3graph,j3nodechip}.mjs); no spec imports it.
// Rebuilds the exact v1.38 #states specimens (Usage.vue:490-511) with zero custom parityInputs for P5 (#221).
export const parityInputs: readonly string[] = [];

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

const graphLegend: J3GraphLegendItem[] = [
  { state: "working", label: "Working" },
  { state: "review", label: "Review" },
  { state: "queued", label: "Queued" },
];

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

  const renderSpecimen = () => {
    if (componentName === "J3Graph") {
      return h(
        J3Graph,
        assertParityProps("J3Graph", {
          id: "pg-graph",
          nodes: groupedNodes,
          groups: teams,
          links: groupedLinks,
          modelValue: "plan",
          height: 520,
          legend: graphLegend,
          ...baseProps,
        }),
        {
          title: ({ node }: { node: J3GraphNode }) => node.label,
          time: ({ node }: { node: J3GraphNode }) => node.time,
          meta: ({ node }: { node: J3GraphNode }) => `${node.model} · ${node.role}`,
          counts: ({ node }: { node: J3GraphNode }) => node.counts,
        },
      );
    }
    if (componentName === "J3NodeChip") {
      return h(
        J3NodeChip,
        assertParityProps("J3NodeChip", {
          id: "pg-nodechip",
          density: "compact",
          state: "working",
          selected: false,
          ...baseProps,
        }),
        {
          title: () => "Documentation reviewer",
          state: () => h(J3Status, { state: "working" }),
          time: () => "14:15",
          meta: () => "Local preview · high",
          counts: () => "2 requests · 4 checks",
        },
      );
    }
    throw new Error(`parity-graph.ts renders J3Graph or J3NodeChip, not ${componentName}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { motion: "reduce", style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [renderSpecimen()]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void nextTick(() => {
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
    holder.style.cssText =
      typeof input.width === "number"
        ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px`
        : "position: absolute; display: flex; align-items: flex-start";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
