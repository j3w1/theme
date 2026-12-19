<script setup lang="ts">
import { J3Cluster, J3RelativeTime } from "@j3w1/ui";

const now = Date.now();
</script>

<template>
  <J3Cluster>
    <J3RelativeTime :time="now - 180000" />
    <J3RelativeTime :time="now - 14400000" />
    <J3RelativeTime :time="now - 3456000000" />
  </J3Cluster>
</template>
