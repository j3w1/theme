<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3RouteProgress, J3Tabs } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const idle = ref("Work");
const navigating = ref("Logs");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Idle (no route bar)</small>
      <div class="docs-state-render">
        <J3AppBar brand="app" data-j3-component="J3AppBar" data-j3-state="idle">
          <J3Tabs v-model="idle" label="Sections" :items="['Work', 'Logs']" />
        </J3AppBar>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Route navigating (2 px top progress)</small>
      <div class="docs-state-render">
        <J3AppBar brand="app">
          <J3Tabs v-model="navigating" label="Sections" :items="['Work', 'Logs']" />
          <template #route>
            <J3RouteProgress inline :progress="58" label="Route" />
          </template>
        </J3AppBar>
      </div>
    </div>
  </StateGrid>
</template>
