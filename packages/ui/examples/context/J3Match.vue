<script setup lang="ts">
import { ref } from "vue";
import { J3Match, J3SearchField, J3Stack } from "@j3w1/ui";

const query = ref("scrollbar");
</script>

<template>
  <J3Stack>
    <J3SearchField v-model="query" label="Find words" />
    <p><J3Match text="Scrollbar settings · Café Lima" :query="query" /></p>
  </J3Stack>
</template>

<style scoped>
p {
  max-width: 100%;
  margin: 0;
  line-height: calc(1.538462rem * 0.8125);
}
</style>
