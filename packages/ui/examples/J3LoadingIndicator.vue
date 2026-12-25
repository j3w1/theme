<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator, J3Progress, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Cluster style="gap: 12px 24px">
      <J3LoadingIndicator size="sm" label="Inline 12 px (buttons & trees)" />
      <J3LoadingIndicator label="Checking status" />
      <J3LoadingIndicator size="lg" label="Block 24 px" />
    </J3Cluster>
    <!-- When the share done is known, J3Progress says more than a spinner. -->
    <J3Progress caption="Determinate (3 px solid red · round ends)" label="Preparing files" :value="68" />
    <J3Progress caption="Indeterminate (30% solid red · 1.1 s per loop)" label="Loading" />
  </J3Stack>
</template>
