<script setup lang="ts">
import { ref } from "vue";
import { J3FileInput, type J3FileInputFile } from "@j3w1/ui";

const files = ref<J3FileInputFile[]>([new File([new Uint8Array(2458)], "release-notes.md")]);
</script>

<template>
  <J3FileInput v-model="files" aria-label="Attachment" accept=".txt,.md" compact />
</template>
