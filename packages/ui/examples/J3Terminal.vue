<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const lines: J3TerminalLine[] = [
  { prompt: { user: "j3w1@workstation", path: "~/dev/theme", branch: "main" }, cmd: "pnpm test" },
  { parts: [" ", ["✓", "ok"], " packages/ui/tests/diff-terminal.test.ts ", ["(9 tests)", "dim"]] },
  { progress: 75, label: "Packing", detail: "1.4 s" },
  { blank: true },
  { level: "ok", text: "Ready for review" },
];
</script>

<template>
  <J3Terminal label="Build output" :lines="lines" :height="240" cursor />
</template>
