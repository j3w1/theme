<script setup lang="ts">
import { computed, ref } from "vue";
import {
  J3Button, J3Chart, J3FilterBar, J3Page, J3Segmented, J3Sparkline, J3Stat, J3Status, J3Table, J3Toolbar,
  type J3ChoiceValue, type J3StatusState, type J3TableColumn,
} from "@j3w1/ui";

const props = withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false });

const period = ref<J3ChoiceValue>("7 d");
const metric = ref<J3ChoiceValue>("Cartons");
const query = ref("");
const statusFilter = ref<J3ChoiceValue | undefined>("All");

const days30 = Array.from({ length: 30 }, (_, i) => (i === 29 ? "Today" : `Dec ${i + 3}`));
const cartons30 = [52, 64, 71, 66, 58, 42, 39, 61, 74, 68, 79, 72, 46, 41, 63, 77, 69, 82, 75, 48, 43, 66, 80, 64, 78, 71, 86, 79, 44, 38];
const weight30 = [340, 420, 470, 435, 385, 280, 255, 405, 490, 450, 525, 475, 305, 270, 415, 510, 455, 545, 495, 315, 285, 435, 530, 410, 520, 465, 580, 535, 290, 245];

const summaryByPeriod = {
  "7 d": {
    startDate: "Dec 26",
    endDate: "Today",
    periodLabel: "last 7 days",
    chartPeriod: "Dec 26–Today",
    ordersReady: { value: 142, change: "▲ 14.2 %", history: [18, 22, 19, 25, 21, 17, 20] },
    dispatchedValue: { value: "$48,250", change: "▲ 6.2 %", history: [6100, 7400, 6850, 7920, 6980, 6200, 6800] },
    onTimeRate: { value: "96.4 %", change: "▼ 0.8 pp", changeTone: "loss" as const, history: [97.0, 96.8, 97.4, 96.2, 96.6, 96.1, 96.4] },
    delayed: { value: 3, change: "▼ 25.0 %", changeTone: "gain" as const, history: [5, 4, 4, 3, 4, 3, 3] },
    overviewCartonsTotal: "460 cartons",
    overviewCartonsChange: "▲ 9.4 %",
    overviewWeightTotal: "3,045 kg",
    overviewWeightChange: "▲ 7.8 %",
    cartons: [
      { label: "Dec 26", value: 64 },
      { label: "Dec 27", value: 78 },
      { label: "Dec 28", value: 71 },
      { label: "Dec 29", value: 86 },
      { label: "Dec 30", value: 79 },
      { label: "Dec 31", value: 44 },
      { label: "Today", value: 38 },
    ],
    cartonsPrev: [56, 62, 66, 71, 68, 49, 41],
    weight: [
      { label: "Dec 26", value: 410 },
      { label: "Dec 27", value: 520 },
      { label: "Dec 28", value: 465 },
      { label: "Dec 29", value: 580 },
      { label: "Dec 30", value: 535 },
      { label: "Dec 31", value: 290 },
      { label: "Today", value: 245 },
    ],
    weightPrev: [380, 440, 425, 490, 470, 315, 270],
    lane: {
      value: "128 cartons",
      change: "▲ 12.0 %",
      lastPeriod: "114",
      share: "27.8 %",
      history: [15, 19, 17, 22, 18, 19, 18],
    },
  },
  "30 d": {
    startDate: "Dec 3",
    endDate: "Today",
    periodLabel: "last 30 days",
    chartPeriod: "Dec 3–Today",
    ordersReady: {
      value: 566,
      change: "▲ 9.8 %",
      history: [15, 19, 20, 18, 17, 13, 12, 18, 21, 20, 23, 21, 14, 13, 19, 22, 20, 24, 22, 15, 14, 20, 24, 18, 22, 19, 25, 21, 17, 20],
    },
    dispatchedValue: {
      value: "$191,250",
      change: "▲ 4.9 %",
      history: [5200, 6400, 7100, 6500, 5900, 4300, 4000, 6000, 7300, 6700, 7800, 7100, 4700, 4200, 6200, 7600, 6800, 8100, 7400, 4900, 4400, 6500, 7900, 6100, 7400, 6850, 7920, 6980, 6200, 6800],
    },
    onTimeRate: {
      value: "97.1 %",
      change: "▲ 0.3 pp",
      changeTone: "gain" as const,
      history: [96.6, 97.1, 97.4, 96.9, 96.5, 97.2, 97.6, 96.8, 97.3, 97.0, 96.4, 97.5, 97.8, 97.2, 96.7, 97.4, 97.1, 96.9, 97.6, 97.3, 96.8, 97.2, 97.5, 97.0, 96.8, 97.4, 96.2, 96.6, 96.1, 96.4],
    },
    delayed: {
      value: 6,
      change: "▼ 14.3 %",
      changeTone: "gain" as const,
      history: [6, 5, 4, 5, 6, 4, 3, 5, 4, 5, 6, 4, 3, 4, 5, 3, 4, 5, 4, 3, 4, 5, 4, 5, 4, 4, 3, 4, 3, 3],
    },
    overviewCartonsTotal: "1,896 cartons",
    overviewCartonsChange: "▲ 8.1 %",
    overviewWeightTotal: "12,535 kg",
    overviewWeightChange: "▲ 6.5 %",
    cartons: days30.map((label, i) => ({ label, value: cartons30[i]! })),
    cartonsPrev: [48, 56, 62, 60, 54, 40, 36, 55, 66, 61, 70, 65, 43, 39, 57, 68, 63, 74, 67, 45, 40, 59, 71, 56, 62, 66, 71, 68, 49, 41],
    weight: days30.map((label, i) => ({ label, value: weight30[i]! })),
    weightPrev: [315, 370, 410, 395, 355, 265, 240, 365, 435, 405, 465, 430, 285, 255, 375, 450, 415, 490, 445, 295, 265, 390, 470, 380, 440, 425, 490, 470, 315, 270],
    lane: {
      value: "508 cartons",
      change: "▲ 10.5 %",
      lastPeriod: "460",
      share: "26.8 %",
      history: [13, 17, 19, 16, 15, 11, 10, 16, 20, 18, 21, 19, 12, 11, 17, 21, 18, 22, 20, 13, 12, 18, 21, 15, 19, 17, 22, 18, 19, 18],
    },
  },
} as const;

const summary = computed(() => summaryByPeriod[period.value === "30 d" ? "30 d" : "7 d"]);

const chartItems = computed(() => (metric.value === "Weight" ? summary.value.weight : summary.value.cartons));
const comparisonItems = computed(() => (metric.value === "Weight" ? summary.value.weightPrev : summary.value.cartonsPrev));
const chartLabel = computed(() =>
  metric.value === "Weight"
    ? `Dispatched weight · kg · ${summary.value.chartPeriod}`
    : `Dispatched cartons · count · ${summary.value.chartPeriod}`,
);
const chartUnit = computed(() => (metric.value === "Weight" ? "kg" : "cartons"));
const overviewTotal = computed(() =>
  metric.value === "Weight" ? summary.value.overviewWeightTotal : summary.value.overviewCartonsTotal,
);
const overviewChange = computed(() =>
  metric.value === "Weight" ? summary.value.overviewWeightChange : summary.value.overviewCartonsChange,
);

type QueueOrder = {
  id: string;
  destination: string;
  cartons: number;
  status: J3StatusState;
  statusLabel: string;
};

const orders: QueueOrder[] = [
  { id: "Q-418", destination: "Arequipa", cartons: 14, status: "warning", statusLabel: "Delayed" },
  { id: "Q-419", destination: "Cusco", cartons: 9, status: "working", statusLabel: "Packing" },
  { id: "Q-420", destination: "Lima North", cartons: 22, status: "ok", statusLabel: "Ready" },
  { id: "Q-421", destination: "Trujillo", cartons: 11, status: "warning", statusLabel: "Delayed" },
  { id: "Q-422", destination: "Piura", cartons: 16, status: "ok", statusLabel: "Ready" },
];

const columns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "statusLabel", label: "Status", width: "6.5rem" },
  { key: "destination", label: "Destination" },
  { key: "cartons", label: "Cartons", numeric: true },
];

const filteredOrders = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const chosen = String(statusFilter.value ?? "All");
  return orders.filter((row) => {
    const matchesStatus = chosen === "All" || row.statusLabel === chosen;
    const text = `${row.id} ${row.destination} ${row.statusLabel}`.toLowerCase();
    return matchesStatus && words.every((word) => text.includes(word));
  });
});

function inspectDelayed() {
  statusFilter.value = "Delayed";
  query.value = "";
}
</script>

<template>
  <J3Page
    :role="props.embedded ? 'region' : undefined"
    :aria-label="props.embedded ? 'Dispatch overview' : undefined"
  >
    <template #header>
      <div class="db-row-head">
        <div class="db-title-block">
          <component :is="props.embedded ? 'h3' : 'h1'" class="db-title">Dispatch overview</component>
          <small class="db-subtitle">Outbound orders, throughput and the active queue.</small>
        </div>
        <J3Toolbar v-model="period" label="Period" :items="['7 d', '30 d']" />
      </div>
    </template>

    <div class="db-kpi-grid">
      <J3Stat
        framed
        tone="heading"
        animate
        label="Orders ready"
        :value="summary.ordersReady.value"
        :change="summary.ordersReady.change"
        comparison="vs last period"
      >
        <J3Sparkline
          type="area"
          full
          :label="`Orders ready · orders · ${summary.periodLabel}`"
          :items="summary.ordersReady.history"
        />
        <template #footer>
          <span>{{ summary.startDate }}</span>
          <span>{{ summary.endDate }}</span>
        </template>
      </J3Stat>

      <J3Stat
        framed
        tone="heading"
        animate
        label="Dispatched (USD)"
        :value="summary.dispatchedValue.value"
        :change="summary.dispatchedValue.change"
        comparison="vs last period"
      >
        <J3Sparkline
          type="area"
          full
          :label="`Dispatched value · USD · ${summary.periodLabel}`"
          :items="summary.dispatchedValue.history"
        />
        <template #footer>
          <span>{{ summary.startDate }}</span>
          <span>{{ summary.endDate }}</span>
        </template>
      </J3Stat>

      <J3Stat
        framed
        tone="heading"
        animate
        label="On-time rate"
        :value="summary.onTimeRate.value"
        :change="summary.onTimeRate.change"
        :change-tone="summary.onTimeRate.changeTone"
        comparison="vs last period"
      >
        <J3Sparkline
          type="area"
          full
          :label="`On-time rate · % · ${summary.periodLabel}`"
          :items="summary.onTimeRate.history"
        />
        <template #footer>
          <span>{{ summary.startDate }}</span>
          <span>{{ summary.endDate }}</span>
        </template>
      </J3Stat>

      <J3Stat
        framed
        tone="heading"
        animate
        label="Delayed orders"
        :value="summary.delayed.value"
        :change="summary.delayed.change"
        :change-tone="summary.delayed.changeTone"
        comparison="vs last period"
      >
        <J3Sparkline
          type="area"
          full
          :label="`Delayed orders · orders · ${summary.periodLabel}`"
          :items="summary.delayed.history"
        />
        <template #footer>
          <span>{{ summary.startDate }}</span>
          <span>{{ summary.endDate }}</span>
        </template>
      </J3Stat>
    </div>

    <div class="db-main-split">
      <section class="db-panel" aria-label="Throughput overview">
        <div class="db-panel-head">
          <J3Stat
            tone="heading"
            animate
            label="Throughput overview"
            :value="overviewTotal"
            :change="overviewChange"
            comparison="vs last period"
          />
          <J3Segmented v-model="metric" label="Throughput measure" :items="['Cartons', 'Weight']" />
        </div>
        <J3Chart
          type="area"
          :label="chartLabel"
          :unit="chartUnit"
          :items="chartItems"
          :comparison="comparisonItems"
          axis
        />
      </section>

      <section class="db-panel db-focus" aria-label="Priority lane focus">
        <div class="db-panel-head">
          <div class="db-title-block">
            <strong class="db-focus-title">Priority lane</strong>
            <small class="db-subtitle">Andes Air · Express</small>
          </div>
          <J3Status state="ok" label="On track" />
        </div>

        <J3Stat
          tone="heading"
          animate
          label="Lane volume"
          :value="summary.lane.value"
          :change="summary.lane.change"
          comparison="vs last period"
        >
          <J3Sparkline
            type="area"
            full
            :label="`Priority lane · cartons · ${summary.periodLabel}`"
            :items="summary.lane.history"
          />
        </J3Stat>

        <div class="db-focus-foot">
          <div class="db-focus-meta">
            <span>Last period {{ summary.lane.lastPeriod }}</span>
            <span>Share <strong>{{ summary.lane.share }}</strong></span>
          </div>
          <J3Button variant="secondary" @click="inspectDelayed">Inspect delayed</J3Button>
        </div>
      </section>
    </div>

    <div class="db-row-head">
      <component :is="props.embedded ? 'h3' : 'h2'" class="db-section-title">Active queue</component>
      <J3FilterBar
        v-model="query"
        v-model:active="statusFilter"
        label="Filter queue"
        :filters="['All', 'Delayed', 'Packing', 'Ready']"
      />
    </div>

    <J3Table
      label="Active queue"
      :columns="columns"
      :column-set="orders"
      :rows="filteredOrders"
      row-key="id"
      stack
      empty="No orders match the current filter."
    >
      <template #cell="{ column, row, value }">
        <J3Status
          v-if="typeof column === 'object' && column.key === 'statusLabel'"
          :state="(row as QueueOrder).status"
          :label="String(value)"
        />
        <template v-else>{{ value }}</template>
      </template>
    </J3Table>
  </J3Page>
</template>

<style scoped>
.db-row-head,
.db-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--v5-size-space-12);
  min-width: 0;
}

.db-title-block {
  display: grid;
  gap: var(--v5-size-space-4);
  min-width: 0;
}

.db-title,
.db-section-title {
  margin: 0;
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-h2);
  font-weight: var(--font-weight-bold);
  line-height: var(--v5-type-leading-heading);
}

.db-subtitle {
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
}

.db-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--v5-size-space-12);
  align-items: stretch;
  min-width: 0;
}

.db-main-split {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  align-items: stretch;
  min-width: 0;
}

.db-panel {
  display: grid;
  align-content: start;
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-16);
  border: var(--v5-size-hair) solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.db-focus {
  align-content: space-between;
}

.db-focus-title {
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-panel);
  font-weight: var(--font-weight-bold);
}

.db-focus-foot {
  display: grid;
  gap: var(--v5-size-space-8);
  padding-top: var(--v5-size-space-8);
  border-top: var(--v5-size-hair) solid var(--color-v5-line);
}

.db-focus-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--v5-size-space-8);
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
}

.db-focus-meta strong {
  color: var(--color-v5-heading);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 899px) {
  .db-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .db-main-split {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .db-kpi-grid {
    gap: var(--v5-size-space-8);
  }
}
</style>
