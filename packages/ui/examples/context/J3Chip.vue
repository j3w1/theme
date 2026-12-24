<script setup lang="ts">
import { ref } from "vue";
import { J3Badge, J3Button, J3Chip, J3Cluster } from "@j3w1/ui";

const views = [{ label: "All", count: 70 }, { label: "New", count: 10 }, { label: "Changed" }];
const view = ref("All");
const everyFilter = ["Ready", "Peru", "In stock"];
const filters = ref([...everyFilter]);
</script>

<template>
  <J3Cluster>
    <J3Chip v-for="item in views" :key="item.label" :pressed="view === item.label" :label="item.label" @click="view = item.label">
      <span>{{ item.label }}</span>
      <J3Badge v-if="item.count" :label="item.count" />
    </J3Chip>
  </J3Cluster>
  <J3Cluster>
    <J3Chip v-for="filter in filters" :key="filter" :label="filter" removable @remove="filters = filters.filter((other) => other !== filter)" />
    <J3Button v-if="filters.length < everyFilter.length" variant="tertiary" @click="filters = [...everyFilter]">Reset filters</J3Button>
  </J3Cluster>
</template>
