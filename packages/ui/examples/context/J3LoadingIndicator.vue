<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3LoadingIndicator size="sm" label="12 px inline" />
    <J3LoadingIndicator label="16 px default" />
    <J3LoadingIndicator size="lg" label="24 px block" />
  </J3Cluster>
</template>
