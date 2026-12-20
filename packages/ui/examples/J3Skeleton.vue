<script setup lang="ts">
import { J3Skeleton, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack :gap="12">
    <J3Skeleton :lines="5" label="Loading release notes" />
    <J3Skeleton avatar label="Loading author card" />
    <J3Skeleton :lines="4" label="Loading table rows" />
  </J3Stack>
</template>
