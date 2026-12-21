<script setup lang="ts">
import { ref } from "vue";
import { J3Multiselect } from "@j3w1/ui";

const topics = ref(["Releases", "Components"]);
const options = ["Releases", "Components", "Guides", "App themes"];
</script>

<template>
  <J3Multiselect v-model="topics" label="Topics" :options="options" searchable />
</template>
