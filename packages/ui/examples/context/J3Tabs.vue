<script setup lang="ts">
import { ref } from "vue";
import { J3Tabs } from "@j3w1/ui";

const documents = ["Labels", "Orders", "Receipts", "Invoices", "Notes", "Shipments", "Activity", "Archive"];
const current = ref<string | number>("Labels");
</script>

<template>
  <!-- J3Tabs scrolls sideways by itself when the tabs do not fit, so it needs no wrapper. -->
  <J3Tabs v-model="current" :items="documents" label="Documents" />
</template>
