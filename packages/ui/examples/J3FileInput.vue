<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3FileInput, J3Stack, J3Switch, type J3FileInputFile } from "@j3w1/ui";

const dragging = ref(false);
// Files a server already knows can prefill the list by name and size; only picked files are submitted.
const uploads = ref([
  { name: "tokens.resolved.json", size: 49152, done: true },
  { name: "j3w1-ui-5.0.0.tgz", size: 319488, progress: 64 },
  { name: "archive-full.zip", size: 15518924, error: "Exceeds 10 MB limit. Compress or split the archive." },
] as J3FileInputFile[]);
const single = ref<J3FileInputFile[]>([]);
</script>

<template>
  <J3Stack :gap="8" style="max-width: 520px">
    <J3Cluster :gap="8" justify="space-between">
      <strong style="color: var(--color-v5-text); font-size: var(--v5-type-font-ui)">Multiple files</strong>
      <J3Switch v-model="dragging" label="Drag preview" />
    </J3Cluster>
    <J3FileInput v-model="uploads" :dragging="dragging" accept=".png,.svg,.json,.tgz" :max-bytes="10485760" :max-files="5" multiple style="max-width: none" />
    <h4 style="margin: 0">Single file</h4>
    <J3FileInput v-model="single" accept=".png,.svg" :max-bytes="10485760" style="max-width: none" />
  </J3Stack>
</template>
