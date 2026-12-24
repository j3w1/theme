<script setup lang="ts">
import { J3Badge, J3Chip, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="8" justify="center">
    <J3Badge tone="ok" label="Ready" />
    <J3Chip label="Batch 14" />
  </J3Cluster>
</template>
