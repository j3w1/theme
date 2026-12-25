<script setup lang="ts">
import { computed, ref } from "vue";
import { J3VersionSwitch, type J3VersionOptionObject } from "@j3w1/ui/docs";

const releases = [
  { id: "current", short: "2.3", label: "2.3 · current" },
  { id: "previous", short: "2.2", label: "2.2 · archive" },
];

const selectedId = ref("current");
const current = computed(() => releases.find((r) => r.id === selectedId.value)?.short ?? "2.3");
const options = computed(() =>
  releases.map((r) => ({ id: r.id, label: r.label, checked: r.id === selectedId.value })),
);

function onSelect(option: J3VersionOptionObject): void {
  if (option.id) selectedId.value = option.id;
}
</script>

<template>
  <J3VersionSwitch class="version" :label="current" :options="options" @select="onSelect" />
</template>

<style scoped>
.version {
  justify-self: start;
}
</style>
