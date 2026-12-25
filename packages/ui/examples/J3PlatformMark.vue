<script setup lang="ts">
import { J3Chip, J3Cluster, J3PlatformMark, J3Text, registerMarks } from "@j3w1/ui";

registerMarks({
  north: { svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>', color: "#ffa2a7" },
  east: { svg: '<svg viewBox="0 0 16 16"><path d="M3 1 15 8 3 15V10L8 8 3 6Z"/></svg>', color: "#07c160" },
  studio: { svg: '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>', color: "#d9a6ff" },
});
</script>

<template>
  <J3Cluster>
    <J3Chip v-for="name in ['north', 'east', 'studio']" :key="name"><J3PlatformMark :platform="name" />{{ name }}</J3Chip>
    <J3Text kind="small" text="Local example marks registered by the docs" />
  </J3Cluster>
</template>
