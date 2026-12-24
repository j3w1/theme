<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";
import { J3DocsLayout } from "@j3w1/ui/docs";
</script>

<template>
  <J3DocsLayout>
    <template #navigation>Guides</template>
    <J3Prose as="p">Follow a container from pickup to delivery.</J3Prose>
    <template #outline>Arrival</template>
  </J3DocsLayout>
</template>
