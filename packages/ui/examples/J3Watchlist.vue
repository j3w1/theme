<script setup lang="ts">
import { ref } from "vue";
import { J3Watchlist, type J3WatchlistItem, type J3WatchlistSummaryTile, type J3WatchlistTab } from "@j3w1/ui";

const tab = ref<J3WatchlistTab>("Watchlist");

const summary: readonly J3WatchlistSummaryTile[] = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];

const items: readonly J3WatchlistItem[] = [
  { code: "USD", name: "US Dollar Reserve", subtitle: "Alderstone Operating · USD", amount: 84240.5, currency: "USD", changePct: 1.84, sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5], watched: true },
  { code: "CNY", name: "Renminbi Settlement", subtitle: "Supplier Clearing · CNY", amount: 305840, currency: "CNY", changePct: 0.62, sparkline: [301000, 302400, 303100, 302900, 304600, 305840], watched: true },
  { code: "PEN", name: "Sol Working Account", subtitle: "Retail Treasury · PEN", amount: 41280, currency: "PEN", changePct: -0.45, sparkline: [41900, 41820, 41650, 41700, 41420, 41280], watched: true },
  { code: "EUR", name: "Euro Escrows", subtitle: "Freight Buffer · EUR", amount: 14600, currency: "EUR", changePct: -0.92, sparkline: [14920, 14850, 14790, 14720, 14680, 14600], watched: false },
  { code: "GBP", name: "Sterling Hold", subtitle: "Sample Accounts · GBP", amount: 8940, currency: "GBP", changePct: 0.28, sparkline: [8890, 8900, 8915, 8910, 8925, 8940], watched: false },
];
</script>

<template>
  <J3Watchlist
    v-model:tab="tab"
    :summary="summary"
    :items="items"
    as-of="14:02"
    source="Delayed 10 min"
  />
</template>
