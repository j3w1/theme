<script setup lang="ts">
import { onMounted } from "vue";
import { J3Code, J3Link, J3Stack, type J3CodeTab } from "@j3w1/ui";

// Optional lazy syntax highlighting when the `shiki` peer is installed.
onMounted(() => {
  void import("@j3w1/ui/code");
});

const tabs: J3CodeTab[] = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from 'vue'
import { J3Status } from '@j3w1/ui'

// Count parcels ready for pickup
const count = ref(18)
function collect(boxes: number) {
  count.value -= boxes
}`,
    highlights: [5, 6],
  },
  {
    label: "Template",
    lang: "vue",
    text: `<section class="pickup">
  <J3Status state="ok" label="Ready" :count="count"/>
  <button @click="collect(1)" :disabled="!count">Collect</button>
</section>`,
  },
  {
    label: "Style",
    lang: "css",
    text: `.pickup {
  display: flex;
  align-items: center;
  gap: var(--gap);
}`,
  },
];
const order = '{ "order": "R22", "boxes": [4, 8] }';
const stops: [string, number][] = [
  ["Arequipa", 18], ["Lima", 6], ["Cusco", 25], ["Piura", 12], ["Tacna", 4], ["Iquitos", 16], ["Trujillo", 9], ["Chiclayo", 21],
];
const routes = `export const routes = [\n${
  stops.map(([city, boxes], index) => `  {\n    id: 'R${14 + index}', city: '${city}', boxes: ${boxes}\n  }`).join(",\n")
}\n]`;
</script>

<template>
  <J3Stack :gap="16">
    <J3Code lang="vue" language="Vue" label="Pickup.vue" :tabs="tabs" line-numbers />
    <div class="links">
      <p>Copy <J3Code lang="ts" inline text="count" /> or select a range of lines.</p>
      <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" />
    </div>
    <p>Call <J3Code lang="ts" inline text="collect(1)" /> to update the count.</p>
    <J3Code lang="json" language="JSON" label="pickup.json" :text="order" />
    <J3Code lang="ts" language="TypeScript" label="routes.ts" :text="routes" line-numbers :highlights="[3, 6]" />
  </J3Stack>
</template>

<style scoped>
.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--v5-size-space-12) var(--v5-size-space-16);
}
p {
  margin: 0;
  font-size: var(--v5-type-font-reading);
  line-height: 1.6;
}
</style>
