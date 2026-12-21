<script setup lang="ts">
import { ref } from "vue";
import { J3VersionSwitch, type J3VersionOptionObject } from "@j3w1/ui/docs";

const current = ref("5.0.0");
const options = [
  { id: "current", label: "5.0.0 · current", checked: true },
  { id: "previous", label: "4.0.0 · archive" },
];

function onSelect(option: J3VersionOptionObject): void {
  current.value = option.id ?? option.label;
}
</script>

<template>
  <J3VersionSwitch :label="current" :options="options" @select="onSelect" />
</template>
