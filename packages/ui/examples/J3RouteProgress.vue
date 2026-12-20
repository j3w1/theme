<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3RouteProgress, J3Stack, type J3RouteProgressState } from "@j3w1/ui";

const routeState = ref<J3RouteProgressState>("idle");
</script>

<template>
  <J3Stack :gap="12">
    <div style="position: relative; height: 36px; border-bottom: 1px solid var(--color-v5-line)">
      <J3RouteProgress inline :state="routeState" :loading="routeState === 'loading'" label="Opening route" />
    </div>
    <J3Cluster :gap="8">
      <J3Button @click="routeState = 'loading'">Start route</J3Button>
      <J3Button @click="routeState = 'finish'">Finish (100%)</J3Button>
      <J3Button variant="danger" @click="routeState = 'error'">Error</J3Button>
      <J3Button variant="tertiary" @click="routeState = 'idle'">Reset</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
