<script setup lang="ts">
import { J3Pager } from "@j3w1/ui/docs";
</script>

<template>
  <J3Pager
    :previous="{ label: 'Getting started', id: 'usage' }"
    :next="{ label: 'Reference', id: 'api' }"
  />
</template>
