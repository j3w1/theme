<script setup lang="ts">
import { J3Cluster, J3Icon, J3Text } from "@j3w1/ui";

const names = ["incoming", "outgoing", "credit", "refund", "transfer"];
</script>

<template>
  <!-- J3Icon draws in currentColor; the element that holds it supplies the role. -->
  <J3Cluster>
    <J3Cluster v-for="name in names" :key="name"><J3Icon :name="name" :size="18" /><J3Text :text="name" /></J3Cluster>
  </J3Cluster>
</template>
