<script setup lang="ts">
import { computed, ref } from "vue";
import {
  J3Chart, J3FilterBar, J3Grid, J3Page, J3PageHeader, J3Segmented, J3Sparkline, J3Stat, J3Status, J3Table, J3Toolbar,
  type J3ChoiceValue, type J3StatusState, type J3TableColumn,
} from "@j3w1/ui";

const props = withDefaults(defineProps<{ embedded?: boolean }>(), { embedded: false });

const period = ref<J3ChoiceValue>("7 d");
const metric = ref<J3ChoiceValue>("Cartons");
const query = ref("");
const statusFilter = ref<J3ChoiceValue | undefined>("All");

const summaryByPeriod = {
  "7 d": {
    ordersReady: { value: 142, detail: "+14 vs prior 7 d", history: [18, 22, 19, 25, 21, 17, 20] },
    dispatchedValue: { value: "$48,250", detail: "+6.2 % vs prior 7 d", history: [6100, 7400, 6850, 7920, 6980, 6200, 6800] },
    onTimeRate: { value: "96.4 %", detail: "−0.8 pp vs target", history: [97.0, 96.8, 97.4, 96.2, 96.6, 96.1, 96.4] },
    delayed: { value: 3, detail: "2 awaiting carrier", history: [2, 4, 3, 5, 2, 4, 3] },
    periodLabel: "last 7 days",
    chartPeriod: "Mon–Sun",
    cartons: [
      { label: "Mon", value: 64, color: "rose" as const },
      { label: "Tue", value: 78, color: "rose" as const },
      { label: "Wed", value: 71, color: "rose" as const },
      { label: "Thu", value: 86, color: "rose" as const },
      { label: "Fri", value: 79, color: "rose" as const },
      { label: "Sat", value: 44, color: "rose" as const },
      { label: "Sun", value: 38, color: "rose" as const },
    ],
    weight: [
      { label: "Mon", value: 410, color: "rose" as const },
      { label: "Tue", value: 520, color: "rose" as const },
      { label: "Wed", value: 465, color: "rose" as const },
      { label: "Thu", value: 580, color: "rose" as const },
      { label: "Fri", value: 535, color: "rose" as const },
      { label: "Sat", value: 290, color: "rose" as const },
      { label: "Sun", value: 245, color: "rose" as const },
    ],
  },
  "30 d": {
    ordersReady: { value: 584, detail: "+52 vs prior 30 d", history: [128, 146, 152, 158] },
    dispatchedValue: { value: "$196,400", detail: "+4.9 % vs prior 30 d", history: [44200, 48900, 51100, 52200] },
    onTimeRate: { value: "97.1 %", detail: "+0.3 pp vs target", history: [96.8, 97.0, 97.2, 97.1] },
    delayed: { value: 6, detail: "4 awaiting customs", history: [8, 7, 5, 6] },
    periodLabel: "last 30 days",
    chartPeriod: "Wk 1–Wk 4",
    cartons: [
      { label: "Wk 1", value: 412, color: "rose" as const },
      { label: "Wk 2", value: 458, color: "rose" as const },
      { label: "Wk 3", value: 476, color: "rose" as const },
      { label: "Wk 4", value: 492, color: "rose" as const },
    ],
    weight: [
      { label: "Wk 1", value: 2740, color: "rose" as const },
      { label: "Wk 2", value: 3010, color: "rose" as const },
      { label: "Wk 3", value: 3150, color: "rose" as const },
      { label: "Wk 4", value: 3290, color: "rose" as const },
    ],
  },
} as const;

const summary = computed(() => summaryByPeriod[period.value === "30 d" ? "30 d" : "7 d"]);

const chartItems = computed(() => (metric.value === "Weight" ? summary.value.weight : summary.value.cartons));
const chartLabel = computed(() =>
  metric.value === "Weight"
    ? `Dispatched weight · kg · ${summary.value.chartPeriod}`
    : `Dispatched cartons · count · ${summary.value.chartPeriod}`,
);
const chartUnit = computed(() => (metric.value === "Weight" ? "kg" : "cartons"));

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
</script>

<template>
  <J3Page
    :role="props.embedded ? 'region' : undefined"
    :aria-label="props.embedded ? 'Dispatch overview' : undefined"
  >
    <template #header>
      <J3PageHeader
        :level="props.embedded ? 2 : 1"
        title="Dispatch overview"
        description="Outbound orders, daily throughput and the active queue."
      >
        <template #actions>
          <J3Toolbar v-model="period" label="Period" :items="['7 d', '30 d']" />
        </template>
      </J3PageHeader>
    </template>

    <J3Grid :min="152" :gap="12" align="stretch">
      <J3Stat framed label="Orders ready" :value="summary.ordersReady.value" :detail="summary.ordersReady.detail">
        <J3Sparkline
          color="rose"
          :label="`Orders ready · orders · ${summary.periodLabel}`"
          :items="summary.ordersReady.history"
        />
      </J3Stat>

      <J3Stat
        framed
        label="Dispatched (USD)"
        :value="summary.dispatchedValue.value"
        :detail="summary.dispatchedValue.detail"
      >
        <J3Sparkline
          color="rose"
          :label="`Dispatched value · USD · ${summary.periodLabel}`"
          :items="summary.dispatchedValue.history"
        />
      </J3Stat>

      <J3Stat framed label="On-time rate" :value="summary.onTimeRate.value" :detail="summary.onTimeRate.detail">
        <J3Sparkline
          color="rose"
          :label="`On-time rate · % · ${summary.periodLabel}`"
          :items="summary.onTimeRate.history"
        />
      </J3Stat>

      <J3Stat framed label="Delayed orders" status="warn" :value="summary.delayed.value" :detail="summary.delayed.detail">
        <J3Sparkline
          color="rose"
          :label="`Delayed orders · orders · ${summary.periodLabel}`"
          :items="summary.delayed.history"
        />
      </J3Stat>
    </J3Grid>

    <J3PageHeader :level="2" title="Outbound throughput">
      <template #actions>
        <J3Segmented v-model="metric" label="Throughput measure" :items="['Cartons', 'Weight']" />
      </template>
    </J3PageHeader>

    <J3Chart
      type="bar"
      :label="chartLabel"
      :unit="chartUnit"
      :items="chartItems"
      axis
    />

    <J3PageHeader :level="2" title="Active queue">
      <template #actions>
        <J3FilterBar
          v-model="query"
          v-model:active="statusFilter"
          label="Filter queue"
          :filters="['All', 'Delayed', 'Packing', 'Ready']"
        />
      </template>
    </J3PageHeader>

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
