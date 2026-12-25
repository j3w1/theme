<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3Button, J3Cluster, J3RouteProgress, J3Stack, type J3RouteProgressState } from "@j3w1/ui";

// In an app, set these from the router: beforeEach starts, afterEach finishes, onError fails.
const route = ref<J3RouteProgressState>("idle");
</script>

<template>
  <J3Stack :gap="8">
    <div style="position: relative; width: 100%">
      <J3AppBar brand="j3w1 / docs" />
      <J3RouteProgress inline :loading="route === 'loading'" :state="route" label="Opening route" />
    </div>
    <J3Cluster>
      <J3Button @click="route = 'loading'">Start route</J3Button>
      <J3Button @click="route = 'finish'">Finish (100%)</J3Button>
      <J3Button variant="danger" @click="route = 'error'">Error</J3Button>
      <J3Button variant="tertiary" @click="route = 'idle'">Reset</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
