<script setup lang="ts">
import { J3Pager } from "@j3w1/ui/docs";
</script>

<template>
  <J3Pager
    :previous="{ label: 'Getting started', id: 'build-docs-getting-started' }"
    :next="{ label: 'Reference', id: 'build-docs-reference' }"
  />
</template>
