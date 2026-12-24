<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Range } from "@j3w1/ui";

const timeout = ref(900);
</script>

<template>
  <J3Cluster>
    <J3Range v-model="timeout" :max="2000" :step="50" label="Idle timeout (ms)" />
  </J3Cluster>
</template>
