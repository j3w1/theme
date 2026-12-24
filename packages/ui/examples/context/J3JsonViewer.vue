<script setup lang="ts">
import { ref } from "vue";
import { J3JsonViewer } from "@j3w1/ui";

const path = ref("");
</script>

<template>
  <J3JsonViewer :value="{ order: { id: 'R14', label: 'Queue' }, status: 'Ready' }" @select="path = $event.path" />
  <small v-if="path" role="status">{{ path }}</small>
</template>
