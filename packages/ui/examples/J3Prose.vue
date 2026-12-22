<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";

const notes = `## Packing notes

Every carton gets **one label** and *one mark*. Read [the label guide](#j3barcodelabel) or the [1688 seller page](https://www.1688.com/).

- Print at \`40 × 20 mm\`
- Check the code band

> [!warning] Before you print
> Load the 40 mm roll.`;
</script>

<template>
  <J3Prose :markdown="notes" />
  <J3Prose compact as="section"><p>Review the latest draft before sending it to your supplier.</p></J3Prose>
</template>
