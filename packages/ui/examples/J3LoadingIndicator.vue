<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16">
    <J3LoadingIndicator size="sm" label="Inline 12 px" />
    <J3LoadingIndicator label="Checking status" />
    <J3LoadingIndicator size="lg" label="Block 24 px" />
  </J3Cluster>
</template>
