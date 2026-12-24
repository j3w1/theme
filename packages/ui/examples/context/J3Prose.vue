<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";

const notes = [
  "## Packing notes",
  "",
  "Every carton gets **one label** and *one mark*. Read [the label guide](/theme/components/j3barcodelabel/) or the [1688 seller page](https://www.1688.com/).",
  "",
  "- Print at `40 × 20 mm`",
  "- Check the code band",
  "",
  "> Labels print 1:1; never scale them.",
  "",
  "```shell",
  "pnpm add @j3w1/ui",
  "```",
  "",
  "| Size | Use |",
  "| --- | --- |",
  "| 40 × 20 | Product |",
  "| 100 × 70 | Carton |",
  "",
  "> [!warning] Before you print",
  "> Load the 40 mm roll.",
].join("\n");
</script>

<template>
  <J3Prose class="prose-sample" :markdown="notes" />
</template>

<style scoped>
.prose-sample {
  max-width: 560px;
}
</style>
