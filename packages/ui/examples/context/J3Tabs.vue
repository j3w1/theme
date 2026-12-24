<script setup lang="ts">
import { ref } from "vue";
import { J3ScrollArea, J3Tabs } from "@j3w1/ui";

const documents = ["Labels", "Orders", "Receipts", "Invoices", "Notes", "Shipments", "Activity", "Archive"];
const current = ref<string | number>("Labels");
</script>

<template>
  <J3ScrollArea horizontal label="Document tabs" class="document-tabs">
    <J3Tabs v-model="current" :items="documents" label="Documents" />
  </J3ScrollArea>
</template>

<style scoped>
.document-tabs {
  height: 42px;
}
</style>
