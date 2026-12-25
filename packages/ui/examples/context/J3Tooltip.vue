<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3IconButton, J3Kbd, J3Tooltip } from "@j3w1/ui";

const status = ref("");
</script>

<template>
  <J3Cluster>
    <J3Tooltip text="Refresh (R)">
      <J3IconButton icon="refresh" label="Refresh" @click="status = 'Refreshed'" />
    </J3Tooltip>
    Refresh <J3Kbd>R</J3Kbd>
  </J3Cluster>
  <small v-if="status" role="status">{{ status }}</small>
</template>
