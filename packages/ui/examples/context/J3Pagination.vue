<script setup lang="ts">
import { ref } from "vue";
import { J3Pagination } from "@j3w1/ui";

const page = ref(4);
</script>

<template>
  <J3Pagination v-model="page" :pages="6" />
  <small>Page {{ page }} of 6</small>
</template>

<style scoped>
small {
  color: var(--color-v5-text);
  line-height: calc(1.230769rem * 0.8125);
}
</style>
