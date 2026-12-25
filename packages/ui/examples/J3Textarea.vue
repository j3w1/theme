<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3Text, J3Textarea } from "@j3w1/ui";

const summary = ref("Compact Vue 3.5 components on a true black canvas.");
</script>

<template>
  <!-- Three lines show; longer text scrolls inside. -->
  <J3Stack>
    <J3Textarea v-model="summary" label="Release summary" :max-length="400" :rows="3" />
    <J3Text kind="small" :text="`${summary.length} / 400`" />
  </J3Stack>
</template>
