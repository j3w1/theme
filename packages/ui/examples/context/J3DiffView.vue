<script setup lang="ts">
import { J3DiffView, type J3DiffLine } from "@j3w1/ui";

const lines: J3DiffLine[] = [
  { kind: "context", text: "const jobs = 24" },
  { kind: "remove", text: "const workers = 2", mark: "2" },
  { kind: "add", text: "const workers = 4", mark: "4" },
  { kind: "change", text: "queue.start({ jobs, workers })", mark: ")" },
];
</script>

<template>
  <J3DiffView language="js" :lines="lines" />
</template>
