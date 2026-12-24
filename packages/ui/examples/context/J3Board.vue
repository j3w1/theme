<script setup lang="ts">
import { ref } from "vue";
import { J3Board, type J3BoardColumn } from "@j3w1/ui";

const columns = ref<J3BoardColumn[]>([
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
]);
</script>

<template>
  <J3Board v-model:columns="columns" />
</template>
