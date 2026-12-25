<script setup lang="ts">
import { ref } from "vue";
import { J3Segmented } from "@j3w1/ui";

// The value is an item's value, else its text.
const view = ref<string | number>("Compact");
</script>

<template>
  <J3Segmented v-model="view" label="View" :items="['Compact', 'Wide', 'List']" />
</template>
