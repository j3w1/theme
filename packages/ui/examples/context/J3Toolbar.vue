<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { J3Button, J3Cluster, J3IconButton, J3Toolbar } from "@j3w1/ui";

const view = ref<string | number>("Labels");
const status = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function complete(message: string): void {
  clearTimeout(timer);
  timer = setTimeout(() => {
    status.value = message;
  }, 800);
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <J3Cluster>
    <J3Toolbar v-model="view" label="View" :items="['Labels', 'Reports', 'Notes']" />
    <J3Button icon="save" loading>Building</J3Button>
    <J3Button @click="complete('Test finished')">Test</J3Button>
    <J3IconButton label="Refresh" icon="refresh" @click="complete('Refreshed')" />
  </J3Cluster>
  <small v-if="status" role="status">{{ status }}</small>
</template>
