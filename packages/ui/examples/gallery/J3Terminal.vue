<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const lines: J3TerminalLine[] = [
  "j3w1@workstation  ~/dev/theme  (main)",
  "$ ls -la",
  "drwxr-xr-x  packages/",
  "drwxr-xr-x  scripts/",
  "-rw-r--r--  README.md",
  "$ git status -sb",
  "## main...origin/main [ahead 1]",
  " M packages/ui/src/tokens.css",
  "?? packages/ui/src/J3CopyButton.vue",
  "$ pnpm run build:ports",
  "Reading the palette",
  { level: "ok", text: "Loaded the preview" },
  { level: "warning", text: "One stale asset" },
  { level: "error", text: "Missing icon metadata" },
  "$ pnpm generate",
  "Updating identifiers",
  { level: "ok", text: "Ready for review" },
];
</script>

<template>
  <J3Terminal label="Build output" :lines="lines" :height="340" selectable />
</template>
