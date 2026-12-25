<script setup lang="ts">
import { ref } from "vue";
import { J3Chip, J3Cluster, J3Multiselect } from "@j3w1/ui";

const options = ["Actions", "Forms", "Layout", "Feedback", "Data", "Media"];
const topics = ref(options.slice(0, 3));

function remove(topic: string): void {
  topics.value = topics.value.filter((item) => item !== topic);
}
</script>

<template>
  <J3Multiselect v-model="topics" label="Topics" :options="options" />
  <J3Cluster>
    <J3Chip v-for="topic in topics.slice(0, 2)" :key="topic" :label="topic" removable @remove="remove(topic)" />
    <J3Chip v-if="topics.length > 2" :label="`+${topics.length - 2} more`" />
  </J3Cluster>
</template>
