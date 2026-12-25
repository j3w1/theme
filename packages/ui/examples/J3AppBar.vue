<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3Button, J3Provider, J3RouteProgress, J3Tabs, J3Text } from "@j3w1/ui";

const selected = ref<string | number>("Overview");
const loading = ref(true);
</script>

<template>
  <J3Provider>
    <J3AppBar brand="j3w1 / app">
      <J3Tabs v-model="selected" label="App sections" :items="['Overview', 'Releases', 'Settings']" />
      <template #actions>
        <J3Text tone="ok" text="✓ 5.0.0" />
        <J3Button variant="tertiary" icon="search" aria-label="Search" />
      </template>
      <template #route>
        <J3RouteProgress inline :loading="loading" label="Opening route" />
      </template>
    </J3AppBar>
  </J3Provider>
</template>
