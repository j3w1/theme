<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3FileInput, type J3FileInputFile } from "@j3w1/ui";

const files = ref<J3FileInputFile[]>([]);
</script>

<template>
  <J3Field label="Attachments" required>
    <J3FileInput v-model="files" accept=".png,.svg,.json" multiple :max-files="5" :max-bytes="10485760" />
  </J3Field>
</template>
