<script setup lang="ts">
import { ref } from "vue";
import {
  J3Board, J3Chart, J3Funnel, J3Gantt, J3Grid, J3Heatmap, J3MilestoneTrack, J3PriceChart, J3Stat, J3UptimeBar,
  type J3BoardColumn, type J3GanttItem, type J3MilestoneTrackItem, type J3UptimeBarItem,
} from "@j3w1/ui";
import { J3ExampleFrame } from "@j3w1/ui/docs";
import type { DocPageModel } from "../types";
import DashboardExample from "../components/DashboardExample.vue";
import dashboardCode from "../components/DashboardExample.vue?raw";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* Three screens of related figures, each from one set of sample records. */
defineProps<{ model: DocPageModel }>();

const pipeline = [
  { label: "Quoted", value: 240 }, { label: "Confirmed", value: 186 }, { label: "Packed", value: 143 },
  { label: "In transit", value: 102 }, { label: "Delivered", value: 84 },
];
const receivables = [
  { label: "Current", value: 31480 }, { label: "1–30 d", value: 15840 }, { label: "31–60 d", value: 6270 }, { label: "61+ d", value: 2410 },
];
const landedCost = [
  { label: "Goods", value: 24200 }, { label: "Freight", value: 4200 }, { label: "Duty", value: 2430 },
  { label: "Credit", value: -680 }, { label: "Landed", value: 30150, total: true },
];
const cashBridge = [
  { label: "Opening", value: 42000 }, { label: "Receipts", value: 18400 }, { label: "Freight", value: -7100 },
  { label: "Fees", value: -1250 }, { label: "Closing", value: 52050, total: true },
];
const spend = [
  { label: "Goods", bars: [24, 28] }, { label: "Freight", bars: [16, 14] }, { label: "Duty", bars: [8, 10] }, { label: "Storage", bars: [6, 4] },
];
const rates = [
  { label: "Mon", open: 7.2412, high: 7.2524, low: 7.2398, close: 7.2491 },
  { label: "Tue", open: 7.2491, high: 7.2558, low: 7.2437, close: 7.2462 },
  { label: "Wed", open: 7.2462, high: 7.2512, low: 7.2415, close: 7.2502 },
  { label: "Thu", open: 7.2502, high: 7.2632, low: 7.2468, close: 7.2616 },
  { label: "Fri", open: 7.2616, high: 7.2681, low: 7.2523, close: 7.2564 },
  { label: "Mon 8", open: 7.2564, high: 7.2603, low: 7.2482, close: 7.2519 },
  { label: "Tue 9", open: 7.2519, high: 7.2584, low: 7.2498, close: 7.2572 },
];

const milestones: J3MilestoneTrackItem[] = [
  { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
  { label: "Port arrival", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
  { label: "Vessel departure", planned: "Apr 7", actual: "Apr 7", state: "ok" },
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];
const schedule: J3GanttItem[] = [
  { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
  { label: "Inspection", start: 7, end: 11, range: "Apr 8–11", progress: 1 },
  { label: "Load container", start: 10, end: 15, range: "Apr 11–15", progress: 0.6 },
  { label: "Port transfer", start: 15, end: 20, range: "Apr 16–20", progress: 0 },
  { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
];
const onTime = [
  { label: "Jan", bars: [76, 69] }, { label: "Feb", bars: [85, 74] }, { label: "Mar", bars: [80, 81] },
  { label: "Apr", bars: [94, 78] }, { label: "May", bars: [91, 85] }, { label: "Jun", bars: [98, 90] },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const uptime: J3UptimeBarItem[] = Array.from({ length: 36 }, (_, index) => ({
  label: `Check ${index + 1}`,
  state: index === 12 ? "down" : [11, 13, 25].includes(index) ? "degraded" : "up",
  value: index === 12 ? 0 : 65 + ((index * 43) % 38),
}));
const latency = [2, 8, 16, 31, 42, 33, 21, 14, 9, 4, 2, 1].map((value, index) => ({ value, label: `${index * 25}–${index * 25 + 24} ms` }));
const deploys = Array.from({ length: 168 }, (_, index) => {
  const day = index % 7;
  const hour = Math.floor(index / 7);
  const daylight = Math.max(0.08, Math.sin(((hour - 6) * Math.PI) / 15));
  return {
    label: `${DAYS[day]} ${String(hour).padStart(2, "0")}:00`,
    value: Math.round((day < 5 ? 28 : 9) * daylight * (0.35 + ((index * 13) % 23) / 30)),
  };
});
const weeks = spend.map((item, index) => ({ ...item, label: `Week ${index + 1}` }));
const board = ref<J3BoardColumn[]>([
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
  { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
]);
</script>

<template>
  <DocPageTemplate :model="model" related="none" class="docs-dashboards">
    <template #section-main-page>
      <J3ExampleFrame :code="dashboardCode">
        <DashboardExample embedded />
      </J3ExampleFrame>
    </template>

    <template #section-trade>
      <J3Grid :min="150">
        <J3Stat label="Landed cost" :value="30150" currency="USD" />
        <J3Stat label="Open receivables" :value="56000" currency="USD" />
        <J3Stat label="Delivered" value="84 of 240" />
      </J3Grid>
      <J3Grid :min="308" :gap="24">
        <J3Funnel :items="pipeline" />
        <J3Chart type="hbar" label="Receivables by age · USD" :items="receivables" />
      </J3Grid>
      <J3Grid :min="308" :gap="24">
        <J3Chart type="waterfall" label="Landed cost · USD" :items="landedCost" />
        <J3Chart type="waterfall" label="Cash bridge · USD" :items="cashBridge" />
      </J3Grid>
      <J3Chart type="grouped" label="Spend by category · thousands of USD" :items="spend" :series="['Budget', 'Actual']" axis />
      <J3PriceChart mode="candlestick" title="USD / CNY" :points="rates" as-of="14:02" />
    </template>

    <template #section-shipping>
      <J3Grid :min="308" :gap="24">
        <J3MilestoneTrack label="Shipment PL-84" :items="milestones" />
        <J3Gantt label="Container PL-91 · April" :items="schedule" :today="13" :max="30" />
      </J3Grid>
      <J3Chart type="multi-line" label="Supplier on-time rate (%)" :items="onTime" :series="['Alder Quay', 'Pine Basin']" />
    </template>

    <template #section-developer>
      <J3UptimeBar label="Dispatch API · last 36 checks" :items="uptime" />
      <J3Grid :min="308" :gap="24">
        <J3Chart type="histogram" label="Request latency · ms" :items="latency" />
        <J3Heatmap label="Deploys by hour" :items="deploys" />
      </J3Grid>
      <J3Chart type="combo" label="Completed and planned tasks" :items="weeks" :series="['Completed', 'Planned']" />
      <J3Board v-model:columns="board" label="Release work" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-dashboards :deep(.docs-section) {
  gap: var(--v5-size-space-24);
}

/* The introduction stays 12 px under its heading. */
.docs-dashboards :deep(.docs-section > p) {
  margin-top: calc(-1 * var(--v5-size-space-12));
}
</style>
