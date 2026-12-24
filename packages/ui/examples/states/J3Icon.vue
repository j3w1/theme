<script setup lang="ts">
import { J3Cluster, J3Icon, J3Text } from "@j3w1/ui";

const icons = ["incoming", "outgoing", "credit", "refund", "transfer"] as const;
</script>

<template>
  <J3Cluster>
    <J3Cluster v-for="icon in icons" :key="icon">
      <J3Icon :name="icon" :size="18" />
      <J3Text :text="icon" />
    </J3Cluster>
  </J3Cluster>
</template>
