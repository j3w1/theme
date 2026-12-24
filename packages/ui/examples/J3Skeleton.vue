<script setup lang="ts">
import { J3Skeleton, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <small>Text lines (10 px pill · mixed widths 100 / 92 / 78 / 64 / 40%)</small>
    <J3Skeleton :lines="5" label="Loading release notes" />
    <small>Card with round avatar</small>
    <J3Skeleton avatar label="Loading author card" />
    <small>Table rows</small>
    <J3Skeleton :lines="4" label="Loading table rows" />
  </J3Stack>
</template>
