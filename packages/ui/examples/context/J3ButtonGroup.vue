<script setup lang="ts">
import { ref } from "vue";
import { J3ButtonGroup, J3Cluster, J3IconButton, J3ToggleButton } from "@j3w1/ui";

const icons = ["save", "refresh", "copy"] as const;
const status = ref("");
const names = ref(true);
const dates = ref(false);
</script>

<template>
  <J3Cluster>
    <J3ButtonGroup label="Review actions">
      <J3IconButton v-for="icon in icons" :key="icon" :icon="icon" :label="icon" @click="status = `${icon} requested`" />
    </J3ButtonGroup>
  </J3Cluster>
  <small v-if="status" role="status">{{ status }}</small>
  <h3>Toggle labels</h3>
  <J3Cluster>
    <J3ButtonGroup label="Visible labels">
      <J3ToggleButton v-model="names" label="Names" />
      <J3ToggleButton v-model="dates" label="Dates" />
    </J3ButtonGroup>
  </J3Cluster>
</template>
