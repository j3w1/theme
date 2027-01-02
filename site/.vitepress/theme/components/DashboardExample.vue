<script setup lang="ts">
import { computed, ref } from "vue";
import {
  J3Button, J3Chart, J3FilterBar, J3Grid, J3Page, J3Segmented, J3Sparkline, J3Stat, J3Status, J3Table, J3Toolbar,
  type J3ChoiceValue, type J3StatusState, type J3TableColumn,
} from "@j3w1/ui";

const props = withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false });

const period = ref<J3ChoiceValue>("7 d");
const metric = ref<J3ChoiceValue>("Cartons");
const query = ref("");
const statusFilter = ref<J3ChoiceValue | undefined>("All");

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
    ordersReady: { value: 584, change: "▲ 9.8 %", history: [128, 146, 152, 158] },
    dispatchedValue: { value: "$196,400", change: "▲ 4.9 %", history: [44200, 48900, 51100, 52200] },
    onTimeRate: { value: "97.1 %", change: "▲ 0.3 pp", changeTone: "gain" as const, history: [96.8, 97.0, 97.2, 97.1] },
    delayed: { value: 6, change: "▼ 14.3 %", changeTone: "gain" as const, history: [8, 7, 6, 6] },
    overviewCartonsTotal: "1,838 cartons",
    overviewCartonsChange: "▲ 8.1 %",
    overviewWeightTotal: "12,190 kg",
    overviewWeightChange: "▲ 6.5 %",
    cartons: [
      { label: "Dec 3", value: 412 },
      { label: "Dec 12", value: 458 },
      { label: "Dec 21", value: 476 },
      { label: "Today", value: 492 },
    ],
    cartonsPrev: [384, 418, 442, 456],
    weight: [
      { label: "Dec 3", value: 2740 },
      { label: "Dec 12", value: 3010 },
      { label: "Dec 21", value: 3150 },
      { label: "Today", value: 3290 },
    ],
    weightPrev: [2560, 2790, 2940, 3080],
    lane: {
      value: "514 cartons",
      change: "▲ 10.5 %",
      lastPeriod: "465",
      share: "28.0 %",
      history: [118, 126, 134, 136],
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

    <J3Grid :min="240" :gap="12" align="stretch">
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
    </J3Grid>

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
  .db-main-split {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
