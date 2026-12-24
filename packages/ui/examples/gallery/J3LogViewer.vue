<script setup lang="ts">
import { ref } from "vue";
import { J3LogViewer } from "@j3w1/ui";
import { logs } from "../J3LogViewer.vue";

const follow = ref(false);
</script>

<template>
  <J3LogViewer v-model:follow="follow" :items="logs" :height="130" />
</template>
