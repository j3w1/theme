<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3EmptyState, J3List } from "@j3w1/ui";

const filtered = ref(true);
const files = [{ id: "release", label: "Release notes" }, { id: "report", label: "checks.json" }];
</script>

<template>
  <J3EmptyState v-if="filtered" title="No matching components" message="Try fewer filters.">
    <template #actions><J3Button @click="filtered = false">Reset filters</J3Button></template>
  </J3EmptyState>
  <J3List v-else :items="files" />
</template>
