<script setup lang="ts">
import { J3Cluster, J3Icon, J3Text } from "@j3w1/ui";

const names = ["incoming", "outgoing", "credit", "refund", "transfer", "pr-draft", "pr-running", "pr-failed", "pr-ready", "pr-merged", "pr-closed"];
</script>

<template>
  <!-- J3Icon draws in currentColor, so it takes the text colour of the element that holds it. -->
  <J3Cluster>
    <J3Cluster v-for="name in names" :key="name"><J3Icon :name="name" :size="18" /><J3Text :text="name" /></J3Cluster>
  </J3Cluster>
</template>
