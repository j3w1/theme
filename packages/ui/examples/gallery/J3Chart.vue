<script setup lang="ts">
import { ref } from "vue";
import { J3Chart, J3Grid, J3Stack, J3Text, type J3ChartColorRole, type J3ChartItem } from "@j3w1/ui";

const quotaColors: J3ChartColorRole[] = ["accent", "heading", "green"];
const quotaDays: [day: string, used: [number, number, number], track: number][] = [
  ["Thu", [14, 9, 11], 82],
  ["Fri", [19, 12, 8], 84],
  ["Sat", [8, 5, 4], 77],
  ["Sun", [6, 4, 6], 81],
  ["Mon", [22, 15, 14], 82],
  ["Tue", [18, 13, 12], 89],
  ["Wed", [11, 7, 6], 84],
];
// The last day is still running, so its bars carry a hatched forecast cap.
const quota: J3ChartItem[] = quotaDays.map(([label, used, track], day) => ({
  label,
  track,
  bars: used.map((value, series) => ({
    value,
    forecast: day === quotaDays.length - 1 ? value + 3 : undefined,
    color: quotaColors[series],
  })),
}));

const throughput: J3ChartItem[] = [
  { label: "Mon", track: 72, bars: [{ value: 11, forecast: 16 }, { value: 8 }] },
  { label: "Tue", track: 81, bars: [{ value: 14, forecast: 19 }, { value: 11 }] },
  { label: "Wed", track: 62, bars: [{ value: 17, forecast: 22 }, { value: 13 }] },
  { label: "Thu", track: 56, bars: [{ value: 12, forecast: 17 }, { value: 9 }] },
  { label: "Fri", track: 92, bars: [{ value: 21, forecast: 25 }, { value: 17 }] },
];
// Wednesday has no reading; Sunday belongs to the second series.
const orders: J3ChartItem[] = [
  { label: "Mon", value: 14, series: 0 },
  { label: "Tue", value: 27, series: 0 },
  { label: "Wed", value: null, series: 0 },
  { label: "Thu", value: 33, series: 0 },
  { label: "Fri", value: 22, series: 0 },
  { label: "Sat", value: 36, series: 0 },
  { label: "Sun", value: 40, series: 1 },
];
const storage: J3ChartItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

const picked = ref("");
function pick(item: J3ChartItem): void {
  picked.value = item !== null && typeof item === "object" && "label" in item ? (item.label ?? "") : "";
}
</script>

<template>
  <J3Stack>
    <J3Chart label="Quota used per day" type="grouped" :items="quota" :series="['A', 'B', 'C']" :max="24" values="all" axis track :height="180" @select="pick" />
    <J3Chart label="Daily throughput" type="grouped" :items="throughput" :series="['Built', 'Reviewed']" show-values axis track :height="208" @select="pick" />
    <J3Chart label="Weekly orders" type="line" :items="[8, 13, 12, 24, 15, 17, 22]" axis />
    <J3Text kind="small" text="Red · Built. Rose · Reviewed. Hatched caps · Forecast. Lower track · Cache use." />
    <J3Chart label="Orders per day" type="bar" :items="orders" @select="pick" />
    <J3Grid :min="250">
      <J3Chart label="Storage" type="treemap" :items="storage" @select="pick" />
      <J3Chart label="Forecast" type="forecast" :items="orders" @select="pick" />
    </J3Grid>
    {{ picked }}
  </J3Stack>
</template>
