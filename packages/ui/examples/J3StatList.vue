<script setup lang="ts">
import { J3StatList, type J3StatListItem } from "@j3w1/ui";

const items: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];
</script>

<template>
  <J3StatList title="Treasury snapshot" :items="items" />
</template>
