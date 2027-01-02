<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import {
  J3Button, J3Cluster, J3Graph, J3Stack,
  type J3GraphLayoutInput, type J3GraphLayoutResult, type J3GraphMethods, type J3GraphNode, type J3GraphNodeId,
} from "@j3w1/ui";

const team: readonly J3GraphNode[] = [
  { id: "director", label: "Director", role: "director", color: "accent", state: "working", meta: "Routing active tracks", context: 34, tokens: "28.1k" },
  { id: "an-ren", label: "dev-renovation", role: "analyst", color: "gold", state: "working", meta: "Reviewing layout specs", context: 41, tokens: "15.2k" },
  { id: "des-ren", label: "Design previews", role: "designer", color: "rose", state: "working", meta: "Capturing 1440 and 412 views" },
  { id: "sc-prov", label: "Provider colours", role: "scout", color: "violet", state: "ok", meta: "Verified contrast ratios" },
];
const ids: J3GraphNodeId[] = ["director", "an-ren", "des-ren", "sc-prov"];
const groups = [{ id: "analysts", label: "Analysts · 3" }];
const legend = [{ label: "Assignment", color: "bright" }, { label: "Review", color: "violet" }];
const routes = [
  { id: "event-an-ren", from: "director", to: "an-ren", color: "bright" },
  { id: "event-des-ren", from: "an-ren", to: "des-ren", color: "bright" },
  { id: "event-sc-prov", from: "an-ren", to: "sc-prov", color: "violet" },
];

const graph = useTemplateRef<J3GraphMethods>("graph");
const swapped = ref(false);
const folded = ref(false);
const paused = ref(false);
const offline = ref(false);
const failed = ref<readonly (string | number)[]>([]);
const hovered = ref<J3GraphNodeId | null>(null);

const zoom = computed(() => Math.round((graph.value?.zoom ?? 1) * 100));
const nodes = computed(() =>
  team
    .filter((node) => !folded.value || (node.id !== "des-ren" && node.id !== "sc-prov"))
    .map((node) => (node.id === "director" && paused.value ? { ...node, state: "idle" } : node)),
);
const links = computed(() => {
  const active = folded.value ? routes.filter((link) => link.from !== "an-ren") : routes;
  return offline.value ? [...active, { id: "event-offline", from: "director", to: "offline" }] : active;
});
const chain = computed(() => {
  const at = hovered.value;
  if (at === null) return [];
  return ids.filter((id) => id === at || id === "director" || (at !== "director" && id === "an-ren"));
});

// The Director on top, then the team. Two workers share a row only when both fit.
function pack({ width, nodes: cards, measure }: J3GraphLayoutInput, swap: boolean): J3GraphLayoutResult {
  const wide = width >= 480;
  const pad = 12;
  const gap = 24;
  const span = Math.min(width - 2 * pad, 664);
  const left = (width - span) / 2;
  const cardWidth = wide ? (span - 2 * pad - gap) / 2 : span - 2 * pad;
  const center = (width - cardWidth) / 2;
  const tall = (node: J3GraphNode) => measure(node.id!) ?? 0;
  const [head, lead, ...workers] = cards;
  if (!head || !lead) return {};
  if (swap) workers.reverse();
  let y = pad;
  const placed = [{ id: head.id, x: center, y, width: cardWidth }];
  y += tall(head) + gap;
  const top = y;
  y += 28;
  placed.push(wide
    ? { id: lead.id, x: center - 32, y, width: cardWidth + 64 }
    : { id: lead.id, x: center, y, width: cardWidth });
  y += tall(lead) + gap;
  workers.forEach((node, index) => {
    placed.push({ id: node.id, x: left + pad + (wide ? index * (cardWidth + gap) : 0), y, width: cardWidth });
    if (!wide) y += tall(node) + (index ? 0 : gap);
  });
  if (wide) y += Math.max(44, ...workers.map(tall));
  const offset = 0;
  return {
    nodes: placed.map((node) => ({ ...node, y: node.y + offset })),
    groups: [{ id: "analysts", x: left, y: top + offset, width: span, height: Math.max(y, top + 28 + tall(lead)) + pad - top }],
  };
}
const layout = computed(() => {
  const swap = swapped.value;
  return (input: J3GraphLayoutInput) => pack(input, swap);
});

function toggleOffline(): void {
  offline.value = !offline.value;
  failed.value = [];
}
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Button icon="minus" aria-label="Zoom out" @click="graph?.zoomOut()" />
      <output aria-label="Zoom">{{ zoom }}%</output>
      <J3Button icon="plus" aria-label="Zoom in" @click="graph?.zoomIn()" />
      <J3Button @click="graph?.fit()">Fit</J3Button>
      <J3Button @click="swapped = !swapped">Swap workers</J3Button>
      <J3Button @click="folded = !folded">{{ folded ? "Open team" : "Fold team" }}</J3Button>
    </J3Cluster>
    <J3Graph
      ref="graph"
      label="Analyst assignments"
      density="compact"
      controls="external"
      :height="378"
      :layout="layout"
      :nodes="nodes"
      :links="links"
      :groups="groups"
      :legend="legend"
      :highlight="chain"
      @hover="hovered = $event"
      @route-failed="failed = $event"
    />
    <J3Cluster>
      <J3Button @click="paused = !paused">{{ paused ? "Resume Director" : "Pause Director" }}</J3Button>
      <J3Button @click="toggleOffline">{{ offline ? "Remove link" : "Link offline agent" }}</J3Button>
      <span role="status">{{ failed.length ? `Route failed · ${failed.join(", ")}` : "" }}</span>
    </J3Cluster>
  </J3Stack>
</template>

<style scoped>
output {
  min-width: 4ch;
  font-variant-numeric: tabular-nums;
  text-align: center;
}
</style>
