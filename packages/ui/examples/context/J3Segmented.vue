<script setup lang="ts">
import { ref } from "vue";
import { J3Segmented, type J3ChoiceValue } from "@j3w1/ui";

const sets = [
  ["Compact view", "Standard view", "Detailed view"],
  ["All items", "Open", "In review", "Archived"],
  ["All items", "Open", "Review", "Waiting", "Done"],
  ["All", "Open", "Review", "Paused", "Done", "Archived"],
];
const picked = ref<J3ChoiceValue[]>(["Compact view", "In review", "Review", "Open"]);
</script>

<template>
  <J3Segmented v-for="(items, index) in sets" :key="index" v-model="picked[index]" :label="`${items.length} options`" :items="items" />
</template>
