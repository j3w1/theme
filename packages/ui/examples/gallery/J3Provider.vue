<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator, J3Money, J3Provider } from "@j3w1/ui";
</script>

<template>
  <div style="padding: 10px 12px; border: 1px solid var(--color-v5-line)">
    <J3Provider selectable locale="en" motion="auto">
      <J3Cluster><J3Money :amount="124" currency="USD" /><J3LoadingIndicator label="Updating" /></J3Cluster>
    </J3Provider>
  </div>
</template>
