<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3PageHeader } from "@j3w1/ui";

const last = ref("");
</script>

<template>
  <J3PageHeader title="Shipments" :count="8" :level="3">
    <template #actions>
      <J3Button @click="last = 'Refreshed'">Refresh</J3Button>
    </template>
  </J3PageHeader>
  <small v-if="last" role="status">{{ last }}</small>
</template>
