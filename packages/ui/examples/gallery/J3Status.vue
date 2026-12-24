<script setup lang="ts">
import { J3Cluster, J3Status, type J3StatusState } from "@j3w1/ui";

const states: J3StatusState[] = ["working", "review", "ok", "failed", "waiting", "idle", "queued", "unknown", "absent"];
</script>

<template>
  <J3Cluster>
    <J3Status v-for="state in states" :key="state" :state="state" />
    <!-- A tone replaces the state's own colour. -->
    <J3Status state="ok" tone="violet" label="Violet" />
    <J3Status state="review" tone="bright" label="Bright" />
  </J3Cluster>
</template>
