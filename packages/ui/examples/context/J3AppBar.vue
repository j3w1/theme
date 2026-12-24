<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3Button, J3Switch, J3Tabs, J3Text, J3Tooltip } from "@j3w1/ui";

const destination = ref("");
const longStatus = ref(true);
const status = ref("");
</script>

<template>
  <J3AppBar brand="Portlight" bottom-tabs>
    <template #tabs>
      <J3Tabs v-model="destination" label="Bottom destinations" :items="['Queue', 'Shipments', 'Reports']" />
    </template>
  </J3AppBar>
  <J3AppBar brand="j3w1 / app">
    <template #actions>
      <J3Tooltip v-if="longStatus" text="Three orders await review">
        <span tabindex="0" aria-label="Three orders await review" class="clipped-status">Three orders…</span>
      </J3Tooltip>
      <J3Text v-else text="Idle" />
      <J3Button variant="primary" @click="status = 'Simulated publish'">Publish</J3Button>
    </template>
  </J3AppBar>
  <J3Switch v-model="longStatus" label="Long status" />
  <small v-if="status" role="status">{{ status }}</small>
</template>

<style scoped>
.clipped-status {
  display: block;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
