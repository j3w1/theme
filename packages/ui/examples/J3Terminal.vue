<script setup lang="ts">
import { J3Terminal, type J3TerminalLine } from "@j3w1/ui";

const session: J3TerminalLine[] = [
  { prompt: { branch: "main ●2 ↑1" }, cmd: "ls -la" },
  { parts: [["drwxr-xr-x", "dim"], "  ", ["packages/", "hi"], "   ", ["lrwxrwxrwx", "dim"], "  latest -> v5.0.0   ", ["-rwxr-xr-x", "dim"], "  ", ["scripts/release.sh", "add"]] },
  { parts: [["-rw-r--r--", "dim"], "  j3w1-ui-5.0.0.tgz   ", ["-rw-r--r--", "dim"], "  package.json   ", ["README.md", "key"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "git status -sb && git diff packages/ui/src/tokens.css" },
  { parts: [["## main..origin/main [ahead 1]", "dim"]] },
  { parts: [" ", ["M", "warn"], " packages/ui/src/tokens.css"] },
  { parts: [" ", ["??", "dim"], " packages/ui/src/J3CopyButton.vue"] },
  { parts: [["@@ -18,2 +18,2 @@", "key"]] },
  { parts: [["-  --scrollbar-thumb: 6px;", "del"]] },
  { parts: [["+  --scrollbar-thumb: 4px;", "add"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "pnpm test --run" },
  { parts: [" ", ["✓", "ok"], " packages/ui/src/J3Checkbox.spec.ts ", ["(6 tests, 14 ms)", "dim"]] },
  { parts: [" ", ["○ packages/ui/src/J3DatePicker.spec.ts (1 skipped)", "skip"]] },
  { parts: [" ", ["× packages/ui/src/J3Button.spec.ts > keeps width while busy", "fail"]] },
  { parts: ["   ", ["AssertionError: expected 112 to equal 108", "del"]] },
  { parts: ["   ", ["at Object.<anonymous> (", "dim"], ["src/components/J3Button.vue:42:9", "link"], [")", "dim"]] },
  { blank: true },
  { prompt: { branch: "main" }, cmd: "pnpm build" },
  { parts: [["warning", "warn"], " css bundle approaching 55 KB gzip budget"] },
  { parts: [["error", "err"], "   banned element <select> found at ", ["docs/states.vue:19:5", "link"]] },
  { progress: 75, label: "Packing", detail: "1.4 s" },
  { blank: true },
  { parts: [["Package       Size (gz)  Status", "bold"]] },
  { parts: ["@j3w1/ui css    41.2 KB  ", ["✓ pass", "ok"]] },
  { parts: ["@j3w1/ui js     38.6 KB  ", ["✓ pass", "ok"]] },
  { parts: ["docs preview    ", ["https://example.org/docs", "link"]] },
  { blank: true },
  { parts: ["{", ["\"ts\"", "key"], ":", ["\"09:42:11\"", "str"], ",", ["\"level\"", "key"], ":", ["\"warning\"", "warn"], ",", ["\"code\"", "key"], ":", ["429", "num"], ",", ["\"retry\"", "key"], ":", ["true", "bool"], "}"] },
  { parts: ["Styles: ", ["bold", "bold"], "  ", ["dim", "dim"], "  ", ["italic", "italic"], "  ", ["underline", "underline"], "  ", ["inverse", "inverse"], "  ", ["selection #420f0c", "select"]] },
  { parts: [["[sudo] password for j3w1:", "dim"], " ", ["^C", "err"]] },
];
</script>

<template>
  <J3Terminal class="session" label="Realistic session" :lines="session" :height="460" cursor />
</template>

<style scoped>
.session {
  width: max-content;
  max-width: 100%;
  max-height: 54vh;
}
</style>
