<script setup lang="ts">
import { J3Banner, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Banner state="info" title="Read only" data-j3-component="J3Banner" data-j3-state="info" />
    <J3Banner state="warning" title="Check the address" />
    <J3Banner state="error" title="Save failed" />
    <J3Banner state="ok" title="Draft saved" />
  </J3Stack>
</template>
