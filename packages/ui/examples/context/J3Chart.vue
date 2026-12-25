<script setup lang="ts">
import { ref } from "vue";
import {
  J3Chart, J3Gantt, J3Gauge, J3Graph, J3Grid, J3Heatmap, J3Sparkline, J3StackBar, J3Stat,
  type J3ChartItem, type J3ChartProps, type J3GanttItem, type J3GraphLink, type J3GraphNode, type J3StackBarItem,
} from "@j3w1/ui";

const bridge: J3ChartItem[] = [
  { label: "Opening", value: 42000 },
  { label: "Receipts", value: 18400 },
  { label: "Freight", value: -7100 },
  { label: "Fees", value: -1250 },
  { label: "Closing", value: 52050, total: true },
];
const suppliers: J3ChartItem[] = [
  { label: "Jan", bars: [76, 69] },
  { label: "Feb", bars: [85, 74] },
  { label: "Mar", bars: [80, 81] },
  { label: "Apr", bars: [94, 78] },
  { label: "May", bars: [91, 85] },
  { label: "Jun", bars: [98, 90] },
];
const spend: J3ChartItem[] = [
  { label: "Goods", bars: [24, 28] },
  { label: "Freight", bars: [16, 14] },
  { label: "Duty", bars: [8, 10] },
  { label: "Storage", bars: [6, 4] },
];
const aging: J3ChartItem[] = [
  { label: "Current", value: 31480 },
  { label: "1–30 d", value: 15840 },
  { label: "31–60 d", value: 6270 },
  { label: "61+ d", value: 2410 },
];

interface Cell {
  title: string;
  note: string;
  chart?: J3ChartProps;
}

const cells: Cell[] = [
  { title: "Line", note: "Weekly latency (ms) · hover for crosshair", chart: { type: "line", label: "p95 latency", unit: " ms", items: [{ label: "W1", value: 24 }, { label: "W2", value: 29 }, { label: "W3", value: 27 }, { label: "W4", value: 38 }, { label: "W5", value: 34 }, { label: "W6", value: 42 }] } },
  { title: "Area", note: "Requests / min · soft fade to black", chart: { type: "area", label: "Requests per minute", items: [{ label: "08:00", value: 620 }, { label: "10:00", value: 700 }, { label: "12:00", value: 680 }, { label: "14:00", value: 980 }, { label: "16:00", value: 1240 }] } },
  { title: "Stacked bar", note: "Shipped and in review", chart: { type: "stacked", label: "Shipped and in review", items: [{ label: "Q1", bars: [40, 14] }, { label: "Q2", bars: [50, 16] }, { label: "Q3", bars: [60, 8] }, { label: "Q4", bars: [57, 17] }] } },
  { title: "Grouped bar", note: "Two series with a shared scale", chart: { type: "grouped", label: "Built and reviewed", series: ["Built", "Reviewed"], items: [{ label: "Mon", bars: [42, 24] }, { label: "Tue", bars: [58, 36] }, { label: "Wed", bars: [68, 30] }, { label: "Thu", bars: [52, 44] }] } },
  { title: "Horizontal bar", note: "Bundle size (KB gz)", chart: { type: "hbar", label: "Bundle size", unit: " KB", items: [{ label: "ui/css", value: 41.2 }, { label: "ui/js", value: 38.6 }, { label: "tokens", value: 6.4 }, { label: "icons", value: 3.9 }] } },
  { title: "Donut", note: "Component status · segment gaps", chart: { type: "donut", label: "Component status", items: [{ label: "changed", value: 38 }, { label: "carried", value: 21 }, { label: "new", value: 11 }] } },
  { title: "Sparkline in stat tile", note: "Inline KPI" },
  { title: "Histogram", note: "Build duration distribution (s)", chart: { type: "histogram", label: "Build durations", items: [{ label: "1s", value: 2 }, { label: "2s", value: 4 }, { label: "3s", value: 9 }, { label: "4s", value: 14 }, { label: "5s", value: 11 }, { label: "6s", value: 7 }, { label: "7s", value: 4 }, { label: "8s", value: 2 }] } },
  { title: "Scatter", note: "Size (KB) vs parse time (ms)", chart: { type: "scatter", label: "Size against parse time", items: [{ label: "4 KB", value: 6 }, { label: "9 KB", value: 9 }, { label: "14 KB", value: 12 }, { label: "20 KB", value: 16 }, { label: "27 KB", value: 21 }, { label: "33 KB", value: 24 }, { label: "41 KB", value: 28 }, { label: "outlier · 58 KB", value: 34 }] } },
  { title: "Calendar heatmap", note: "14-week commit activity" },
  { title: "Meter / gauge", note: "Budget used · 41 / 60 KB", chart: { type: "gauge", label: "Budget used", max: 60, items: [{ value: 41.2, detail: "41.2 / 60 KB gzip" }] } },
  { title: "Gantt", note: "5.0 rollout phases" },
];

const commitPattern = [0, 1, 3, 2, 4, 1, 0, 2, 3, 1, 4, 2, 0, 3];
const commits = Array.from({ length: 98 }, (_, index) => commitPattern[(index * 5 + Math.floor(index / 7)) % 14]);
const phases: J3GanttItem[] = [
  { label: "Tokens", start: 0, end: 28 },
  { label: "UI pkg", start: 20, end: 60 },
  { label: "Docs", start: 45, end: 82 },
  { label: "Ship", start: 78, end: 100 },
];
const week: J3ChartItem[] = [
  { label: "Mon", value: 14 },
  { label: "Tue", value: 27 },
  { label: "Wed", value: 22 },
  { label: "Thu", value: 33 },
  { label: "Fri", value: 30 },
  { label: "Sat", value: 36 },
  { label: "Sun", value: 40 },
];
const capacity: (J3ChartItem & J3StackBarItem)[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

const nodes: J3GraphNode[] = [
  { id: "plan", x: 0, y: 0, label: "Planner", role: "Lead", model: "Opus", state: "working" },
  { id: "review", x: 330, y: 0, label: "Verifier", role: "Scout", model: "Neon", state: "review" },
  { id: "docs", x: 165, y: 160, label: "Docs", role: "Design", model: "Astra", state: "queued" },
];
const links: J3GraphLink[] = [
  { from: "plan", to: "review", label: "Review", pulse: true },
  { from: "plan", to: "docs", label: "Draft" },
  { from: "review", to: "docs", label: "Check" },
];
const node = ref<string | number>("");
</script>

<template>
  <J3Chart type="waterfall" label="Cash bridge · USD" :items="bridge" />
  <J3Chart type="multi-line" label="Supplier on-time rate (%)" :items="suppliers" :series="['Alder Quay', 'Pine Basin']" />
  <J3Chart type="combo" label="Budget and actual · thousands of USD" :items="spend" :series="['Budget', 'Actual']" />
  <J3Chart type="hbar" label="Receivables by age · USD" :items="aging" />
  <div class="cells">
    <section v-for="(cell, index) in cells" :key="cell.title" class="cell">
      <header><strong>{{ index + 1 }}. {{ cell.title }}</strong><small>{{ cell.note }}</small></header>
      <J3Chart v-if="cell.chart" v-bind="cell.chart" />
      <J3Stat v-else-if="cell.title === 'Sparkline in stat tile'" framed class="beside" label="Render p95" value="14.2 ms" detail="▼ 12% vs last week">
        <J3Sparkline class="trend" label="Render p95 trend" :items="[9, 12, 10, 13, 11.5, 13.6, 14.2]" />
      </J3Stat>
      <J3Heatmap v-else-if="cell.title === 'Calendar heatmap'" label="Commit activity" :items="commits" :columns="14" />
      <J3Gantt v-else label="Rollout phases" :items="phases" :max="100" :today="62" />
    </section>
  </div>
  <h4>More layouts</h4>
  <J3Grid :min="278" :gap="16">
    <J3Chart type="forecast" label="Forecast · dashed from Fri" :items="week" :forecast-from="4" />
    <J3Chart type="treemap" label="Storage by kind" :items="capacity" />
    <J3StackBar label="Allocation" :items="capacity" />
    <J3Gauge label="Used" :value="64" :forecast="78" />
  </J3Grid>
  <h3>Node diagram</h3>
  <J3Graph v-model="node" class="diagram" label="Review flow" :nodes="nodes" :links="links" :height="286" />
</template>

<style scoped>
.cells {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--v5-size-space-24);
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.cell {
  display: grid;
  gap: var(--v5-size-space-8);
  align-content: start;
  min-width: 0;
}

.cell > header {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8);
  align-items: baseline;
  justify-content: space-between;
}

.cell > header > strong {
  color: var(--color-v5-heading);
}

.cell > header > small {
  font-size: var(--v5-type-font-caption);
  line-height: 16px;
  color: var(--color-v5-muted);
}

/* v1.38's page, not its component, draws these numbered charts without a frame or a visible caption (built html:6096, 6098; A371). */
.cell :deep(.j3-chart) {
  padding: 0;
  background: none;
  border: 0;
}

/* A gauge puts a reading that is too long for its ring in the caption, so that one stays. */
.cell :deep(.j3-chart > figcaption:not(.j3-chart-gauge-meta)) {
  position: absolute;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* v1.38's page sets the small chart beside the value (built html:6099-6100). */
.beside {
  position: relative;
  min-height: 72px;
}

.trend {
  position: absolute;
  top: 50%;
  right: var(--v5-size-space-12);
  width: 120px;
  transform: translateY(-50%);
}

/* v1.38 draws a frame around the drawing, not around its controls and legend (built html:631; A534). */
.diagram :deep(.j3-graph) {
  border: 1px solid var(--color-v5-line);
}

h3 {
  margin: 0;
}
</style>
