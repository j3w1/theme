<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav, type J3SidebarNavValue } from "@j3w1/ui";

const view = ref<J3SidebarNavValue>("queue");
const items = [
  { value: "queue", label: "Queue", count: 8 },
  { value: "live", label: "Active", count: 2 },
  { value: "done", label: "Done", count: 6 },
];
</script>

<template>
  <J3SidebarNav v-model="view" label="Workspaces" :items="items" />
</template>
