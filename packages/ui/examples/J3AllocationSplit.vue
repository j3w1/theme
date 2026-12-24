<script lang="ts">
import type { J3AllocationSplitItem } from "@j3w1/ui";

export const costs: readonly J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];
</script>

<script setup lang="ts">
import { J3AllocationSplit } from "@j3w1/ui";
</script>

<template>
  <J3AllocationSplit title="December settlement split" currency="USD" :items="costs" />
</template>
