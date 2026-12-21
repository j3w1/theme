<script setup lang="ts">
import { J3Avatar, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Avatar name="Ana" :size="24" presence="online" />
    <J3Avatar name="J3" :size="32" presence="away" />
    <J3Avatar name="Ming" :size="32" presence="busy" />
    <J3Avatar name="Rafael" :size="40" presence="offline" />
  </J3Cluster>
</template>
