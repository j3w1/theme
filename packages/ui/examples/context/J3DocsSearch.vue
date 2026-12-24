<script setup lang="ts">
import { ref } from "vue";
import { J3DocsSearch } from "@j3w1/ui/docs";

const note = ref("");
const guides = [
  { id: "start", label: "Add a shipment", group: "Getting started", icon: "plus" },
  { id: "export", label: "Export the manifest", group: "Guides", icon: "download" },
  { id: "status", label: "Delivery states", group: "Reference", icon: "file" },
];
</script>

<template>
  <J3DocsSearch :items="guides" title="Find a guide" @select="note = typeof $event === 'object' ? ($event.label ?? '') : String($event)" />
  <small v-if="note" role="status">{{ note }}</small>
</template>
