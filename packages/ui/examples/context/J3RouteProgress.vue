<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { J3AppBar, J3Button, J3Cluster, J3Link, J3RouteProgress } from "@j3w1/ui";

const loading = ref(false);
const note = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function navigate() {
  clearTimeout(timer);
  loading.value = true;
  timer = setTimeout(() => {
    loading.value = false;
    note.value = "Page loaded";
  }, 800);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="route">
    <div class="bar">
      <J3AppBar brand="j3w1 / app" />
      <J3RouteProgress inline :loading="loading" label="Navigating to release" />
    </div>
    <J3Cluster>
      <J3Button @click="navigate">Simulate route change</J3Button>
      <J3Link href="../../use-in-vue/" label="View beforeEach and afterEach bindings" />
    </J3Cluster>
  </div>
  <small v-if="note" role="status">{{ note }}</small>
</template>

<style scoped>
.route {
  display: grid;
  gap: var(--v5-size-space-8);
  min-width: 0;
}

.bar {
  position: relative;
}
</style>
