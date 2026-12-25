<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3EmptyState } from "@j3w1/ui";

const requested = ref(false);
</script>

<template>
  <J3EmptyState title="No documents yet" message="Documents you add appear here.">
    <template #actions>
      <J3Button variant="primary" @click="requested = true">Add documents</J3Button>
    </template>
  </J3EmptyState>
  <small v-if="requested" role="status">Document picker requested</small>
</template>
