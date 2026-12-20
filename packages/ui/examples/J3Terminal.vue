<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const lines: J3TerminalLine[] = [
  { prompt: { user: "j3w1@workstation", path: "~/dev/theme", branch: "v5" }, cmd: "pnpm run test:ui" },
  {
    parts: [
      " ", ["✓", "ok"], " ", ["diff-terminal.test.ts", "hi"], " ", ["+12", "add"], " ", ["−2", "del"], " ", ["0 skipped", "skip"], " ", ["(140 ms)", "dim"],
    ],
  },
  {
    parts: [
      " ", ["warn", "warn"], " ", ["fail", "fail"], " ", ["err", "err"], " ", ["error", "error"], " ",
      ["target", "key"], "=", ['"v5"', "str"], " ", ["jobs", "key"], "=", ["4", "num"], " ", ["strict", "key"], "=", ["true", "bool"], " ",
      ["https://j3w1.github.io/theme/", "link"],
    ],
  },
  {
    parts: [
      " ", ["bold", "bold"], " · ", ["dim", "dim"], " · ", ["italic", "italic"], " · ",
      ["underline", "underline"], " · ", ["inverse", "inverse"], " · ", ["select", "select"], " · ", ["strikethrough", "strikethrough"],
    ],
  },
  { progress: 75, label: "Packing", detail: "1.4 s" },
  { blank: true },
  { level: "ok", text: "Ready for review" },
];
</script>

<template>
  <J3Terminal label="Build output" :lines="lines" :height="240" cursor />
</template>
