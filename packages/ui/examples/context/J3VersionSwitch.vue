<script setup lang="ts">
import { ref } from "vue";
import { J3VersionSwitch } from "@j3w1/ui/docs";

const releases = [
  { id: "current", label: "2.3 · current" },
  { id: "previous", label: "2.2 · archive" },
];
const current = ref("2.3 · current");
</script>

<template>
  <J3VersionSwitch :label="current" :options="releases" @select="current = $event.label ?? current" />
</template>
