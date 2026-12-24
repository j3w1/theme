<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Status, J3Switch } from "@j3w1/ui";

const strict = ref(true);
const verbose = ref(false);
</script>

<template>
  <J3Cluster>
    <J3Switch v-model="strict" label="Strict dark-only check" />
    <J3Switch v-model="verbose" label="Verbose token log" />
    <J3Status :state="strict ? 'working' : 'idle'" :label="strict ? 'Refreshing' : 'Paused'" />
  </J3Cluster>
</template>
