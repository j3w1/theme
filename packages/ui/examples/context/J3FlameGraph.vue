<script setup lang="ts">
import { J3FlameGraph, type J3FlameGraphItem } from "@j3w1/ui";

const spans: J3FlameGraphItem[] = [
  { id: "run", label: "CI build", worker: "runner", start: 0, end: 4200, state: "ok" },
  { id: "typecheck", parentId: "run", label: "Typecheck", worker: "tsc", start: 100, end: 1600, state: "ok" },
  { id: "tests", parentId: "run", label: "Unit tests", worker: "vitest", start: 1650, end: 4050, state: "failed", detail: "1 failure" },
];
</script>

<template>
  <J3FlameGraph label="Pipeline trace" :items="spans" />
</template>
