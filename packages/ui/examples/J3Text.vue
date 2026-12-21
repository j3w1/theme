<script setup lang="ts">
import { J3Cluster, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Text kind="h2" text="Shipment 4471" />
    <J3Cluster><J3Text text="Standard" /><J3Text tone="bright" text="Bright" /><J3Text tone="violet" text="Violet" /></J3Cluster>
    <J3Cluster><J3Text tone="ok" text="✓ Packed" /><J3Text kind="small" tone="quiet" :text="1280" /><J3Text kind="code" text="release/R14" selectable="all" /></J3Cluster>
  </J3Stack>
</template>
