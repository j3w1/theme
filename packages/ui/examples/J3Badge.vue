<script setup lang="ts">
import { J3Badge, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Badge label="ok" tone="ok" />
    <J3Badge label="warning" tone="warn" />
    <J3Badge label="error" tone="danger" />
    <J3Badge label="info" tone="info" />
  </J3Cluster>
</template>
