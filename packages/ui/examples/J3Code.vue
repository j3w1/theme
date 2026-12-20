<script setup lang="ts">
import { J3Code, type J3CodeTab } from "@j3w1/ui";

const tabs: J3CodeTab[] = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from "vue";

const count = ref(18);
function collect(boxes: number) {
  count.value -= boxes;
}`,
    highlights: [3, 4],
  },
  {
    label: "Template",
    lang: "vue",
    text: `<section class="pickup">
  <button @click="collect(1)" :disabled="!count">Collect</button>
</section>`,
  },
];
</script>

<template>
  <J3Code lang="vue" language="Vue" label="Pickup.vue" :tabs="tabs" line-numbers />
  <p>Call <J3Code lang="ts" inline text="collect(1)" /> to update the count.</p>
</template>
