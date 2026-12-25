<script setup lang="ts">
import { ref } from "vue";
import { J3TagInput } from "@j3w1/ui";

const labels = ref(["vue-3.5", "dark-only"]);
const suggestions = ["tokens", "tools", "theme", "Vue", "docs", "mobile"];
</script>

<template>
  <!-- Enter or comma adds the draft; Backspace on an empty draft removes the last label. -->
  <J3TagInput v-model="labels" label="Labels" placeholder="Add a label" :suggestions="suggestions" />
</template>
