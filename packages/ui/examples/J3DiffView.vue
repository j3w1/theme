<script setup lang="ts">
import { J3DiffView, type J3DiffLine } from "@j3w1/ui";

const lines: J3DiffLine[] = [
  { kind: "context", line: 12, text: "--tab-height: 24px;" },
  { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
  { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
  { kind: "remove", line: 14, text: "--scrollbar-zone: 12px;", mark: "12px" },
  { kind: "add", line: 14, text: "--scrollbar-zone: 16px;", mark: "16px" },
];
</script>

<template>
  <J3DiffView language="css" :lines="lines" split />
</template>
