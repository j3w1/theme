<script setup lang="ts">
import { J3Banner, J3Stack } from "@j3w1/ui";

const items = [
  { state: "info" as const, title: "Read only" },
  { state: "warning" as const, title: "Check the address" },
  { state: "error" as const, title: "Save failed" },
  { state: "ok" as const, title: "Draft saved" },
];
</script>

<template>
  <J3Stack>
    <J3Banner
      v-for="item in items"
      :key="item.state"
      :state="item.state"
      :title="item.title"
    />
  </J3Stack>
</template>
