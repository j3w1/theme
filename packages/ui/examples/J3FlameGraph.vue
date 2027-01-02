<script setup lang="ts">
import { J3FlameGraph, type J3FlameGraphItem } from "@j3w1/ui";

const spans: J3FlameGraphItem[] = [
  { id: "run", label: "Deliver #1182", worker: "coordinator", start: 0, end: 12400, state: "ok", detail: "Full run" },
  { id: "scout", parentId: "run", label: "Inspect records", worker: "scout-fast", start: 200, end: 2400, state: "ok" },
  { id: "build", parentId: "run", label: "Implement component", worker: "build-fast", start: 2500, end: 8900, state: "ok" },
  { id: "write", parentId: "build", label: "Write Vue & CSS", worker: "build-fast", start: 2700, end: 6800, state: "ok" },
  { id: "gen", parentId: "build", label: "Regenerate exports", worker: "build-fast", start: 6900, end: 8700, state: "merged" },
  { id: "review", parentId: "run", label: "Independent review", worker: "review-fast", start: 9100, end: 12200, state: "review" },
  { id: "ci", parentId: "run", label: "Hosted CI checks", worker: "github-ci", start: 11200, end: null, state: "working", detail: "In progress" },
  { id: "merge", parentId: "run", label: "Merge gate", worker: "coordinator", start: null, end: null, state: "queued" },
];
</script>

<template>
  <J3FlameGraph label="Run time breakdown" :items="spans" />
</template>
