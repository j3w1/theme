<script setup lang="ts">
import { ref } from "vue";
import { J3Progress, J3RouteProgress, J3Stack, J3Switch } from "@j3w1/ui";

const routing = ref(false);
</script>

<template>
  <J3Stack>
    <J3Progress caption="Packing @j3w1/ui tarball (3 px solid red · 100 ms)" label="Packing release" :value="68" />
    <J3Progress caption="Complete" :value="100" />
    <!-- Without a value the bar slides until the work ends. -->
    <J3Progress caption="Indeterminate (30% solid red segment · 1.1 s per loop)" label="Working" />
    <J3Progress caption="Route progress bar (2 px solid #f73f35)" label="Route progress" :value="54" style="--v5-size-progress-height: 2px" />
    <div style="position: relative; height: 2px"><J3RouteProgress inline :loading="routing" /></div>
    <J3Switch v-model="routing" label="Show route bar" />
  </J3Stack>
</template>
