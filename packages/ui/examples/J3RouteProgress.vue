<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { J3Button, J3Cluster, J3RouteProgress, J3Stack, type J3RouteProgressState } from "@j3w1/ui";

const loading = ref(false);
const routeState = ref<J3RouteProgressState | undefined>("idle");

// Wire into router navigation hooks (for example vue-router beforeEach / afterEach / onError):
function onBeforeNavigate() {
  routeState.value = "loading";
  loading.value = true;
}
function onAfterNavigate(aborted = false) {
  loading.value = false;
  routeState.value = aborted ? "idle" : "finish";
}
function onNavigateError() {
  loading.value = false;
  routeState.value = "error";
}

onBeforeUnmount(() => {
  loading.value = false;
  routeState.value = "idle";
});
</script>

<template>
  <J3Stack :gap="12">
    <div style="position: relative; height: 36px; border-bottom: 1px solid var(--color-v5-line)">
      <J3RouteProgress inline :loading="loading" :state="routeState" label="Opening route" />
    </div>
    <J3Cluster :gap="8">
      <J3Button @click="onBeforeNavigate">Start (beforeEach)</J3Button>
      <J3Button @click="onAfterNavigate(false)">Finish (afterEach)</J3Button>
      <J3Button variant="danger" @click="onNavigateError">Error (onError)</J3Button>
      <J3Button variant="tertiary" @click="onAfterNavigate(true)">Cancel (aborted)</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
