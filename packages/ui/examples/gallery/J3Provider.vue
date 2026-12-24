<script setup lang="ts">
import { J3Cluster, J3LoadingIndicator, J3Money, J3Provider } from "@j3w1/ui";
</script>

<template>
  <J3Provider selectable locale="en" motion="auto">
    <J3Cluster><J3Money :amount="124" currency="USD" /><J3LoadingIndicator label="Updating" /></J3Cluster>
  </J3Provider>
</template>
