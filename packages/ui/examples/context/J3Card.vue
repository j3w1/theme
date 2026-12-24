<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Card, J3Skeleton, J3Status } from "@j3w1/ui";

const status = ref("");
const loading = ref(true);
</script>

<template>
  <J3Card title="Tarball check">
    <J3Status state="ok" label="pass" />
    Simulated clean install completed in 4.2 s.
    <template #actions>
      <J3Button variant="primary" @click="status = 'Approved locally'">Approve</J3Button>
      <J3Button variant="tertiary" @click="status = 'Install completed in 4.2 s'">Log</J3Button>
    </template>
  </J3Card>
  <J3Card title="Delivery">
    <template #actions>
      <J3Button @click="loading = !loading">{{ loading ? "Show result" : "Show loading" }}</J3Button>
    </template>
    <J3Skeleton v-if="loading" />
    <J3Status v-else state="ok" label="Received" />
  </J3Card>
  <small v-if="status" role="status">{{ status }}</small>
</template>
