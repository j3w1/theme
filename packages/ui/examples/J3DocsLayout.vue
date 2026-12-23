<script setup lang="ts">
import { J3DocsLayout } from "@j3w1/ui/docs";
import { J3Prose } from "@j3w1/ui";
</script>

<template>
  <J3DocsLayout>
    <template #navigation>Portlight</template>
    <J3Prose as="section">
      <h4>First shipment</h4>
      <p>Choose a departure port.</p>
    </J3Prose>
    <template #outline>On this page</template>
  </J3DocsLayout>
</template>
