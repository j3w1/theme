<script setup lang="ts">
import { J3EmptyState, J3Grid, J3List, J3Skeleton } from "@j3w1/ui";

const orders = [
  { id: "R14", label: "Red labels", count: 18, state: "review" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued" },
];
</script>

<template>
  <J3Grid :min="190">
    <J3List :items="orders" />
    <J3Skeleton />
    <J3EmptyState title="No matching orders" message="Clear a filter to see more orders." />
  </J3Grid>
</template>
