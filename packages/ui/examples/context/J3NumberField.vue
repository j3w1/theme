<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3NumberField } from "@j3w1/ui";

const minimum = ref(1);
const maximum = ref(8);
</script>

<template>
  <!-- Each value bounds the other, so the range never turns around. -->
  <J3Cluster>
    <J3NumberField v-model="minimum" label="Minimum" :min="1" :max="maximum" />
    <J3NumberField v-model="maximum" label="Maximum" :min="minimum" :max="8" />
  </J3Cluster>
</template>
