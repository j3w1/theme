<script setup lang="ts">
import { ref } from "vue";
import { J3Multiselect, J3Stack } from "@j3w1/ui";

const topics = ref(["Releases", "Components"]);
</script>

<template>
  <J3Stack style="max-width: 300px">
    <J3Multiselect v-model="topics" label="Topics" :options="['Releases', 'Components', 'Guides', 'App themes']" searchable />
  </J3Stack>
</template>
