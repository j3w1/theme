<script setup lang="ts">
import { ref } from "vue";
import { J3FilterBar } from "@j3w1/ui";

const query = ref("");
const active = ref<string | number | undefined>("All");
const filters = ["All", "Open", "Failed"];
</script>

<template>
  <J3FilterBar
    v-model="query"
    v-model:active="active"
    :filters="filters"
    label="Find a shipment"
    :count="12"
  />
</template>
