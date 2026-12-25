<script setup lang="ts">
import { ref } from "vue";
import { J3DocsSearch } from "@j3w1/ui/docs";

const open = ref(false);
const last = ref("");
const items = [
  { id: "start", label: "Add a shipment", group: "Getting started", icon: "plus" },
  { id: "export", label: "Export the manifest", group: "Guides", icon: "download" },
  { id: "status", label: "Delivery states", group: "Reference", icon: "file" },
];
</script>

<template>
  <J3DocsSearch v-model:open="open" :items="items" title="Search Portlight" @select="last = typeof $event === 'object' ? $event.label ?? '' : String($event)" />
  <small v-if="last" role="status">{{ last }}</small>
</template>
