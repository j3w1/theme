<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ButtonGroup, J3Cluster } from "@j3w1/ui";

const message = ref("");
</script>

<template>
  <J3Cluster :gap="8">
    <J3ButtonGroup label="History">
      <J3Button v-for="action in ['Back', 'Forward', 'Reload']" :key="action" @click="message = action">{{ action }}</J3Button>
    </J3ButtonGroup>
    <small role="status">{{ message }}</small>
  </J3Cluster>
</template>
