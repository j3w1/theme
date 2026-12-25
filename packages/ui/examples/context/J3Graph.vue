<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Disclosure, J3Graph, J3Stack, J3Switch, type J3GraphGroup, type J3GraphNode } from "@j3w1/ui";
import Example from "../gallery/J3Graph.vue";

const open = ref(false);
const orphan = ref(false);
const colors = ["rose", "bright", "accent", "green", "violet", "string", "primary", "line", "muted"].map((name) => `var(--color-v5-${name})`);
const teams: J3GraphGroup[] = colors.map((color, index) => ({ id: `g${index}`, label: `Team ${index + 1}`, x: index * 184, y: 0, width: 176, color }));
const workers = computed<J3GraphNode[]>(() => Array.from({ length: 300 }, (_, index) => {
  const column = index % 9;
  return {
    id: `n${index}`,
    group: `g${column}`,
    x: column * 184 + 8,
    y: 28 + Math.floor(index / 9) * 70,
    width: 160,
    label: `Worker ${index + 1}`,
    state: orphan.value && index === 0 ? "absent" : "working",
    meta: orphan.value ? "Reassigned" : "Assigned",
    color: colors[(column + Number(orphan.value)) % 9],
  };
}));
</script>

<template>
  <Example class="maps" />
  <J3Disclosure v-model:open="open" label="Compare 300 nodes">
    <J3Stack v-if="open">
      <J3Switch v-model="orphan" label="Orphan" />
      <J3Graph label="Team assignments" density="compact" layout="fixed" :height="480" :nodes="workers" :groups="teams" />
    </J3Stack>
  </J3Disclosure>
</template>

<style scoped>
/* v1.38's component page sets these two paragraphs as article text; only its gallery narrows them. */
.maps :deep(p) {
  max-width: none;
  margin: 0;
  line-height: calc(1.538462rem * 0.8125);
}
</style>
