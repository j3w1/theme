<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3MonthPicker, J3Select, J3ToggleButton, type J3MonthSpan } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const states = ["several chosen", "empty", "a span", "invalid", "disabled"];
const surfaces = ["canvas #000000", "surface #0d0707", "raised #0d0707"];
const backgrounds: Record<string, string> = {
  "canvas #000000": "var(--color-v5-canvas)",
  "surface #0d0707": "var(--color-v5-hover)",
  "raised #0d0707": "var(--color-v5-hover)",
};
const state = ref("several chosen");
const surface = ref("canvas #000000");
const several = ref<string[]>(["2026-10", "2026-11", "2026-12"]);
const span = ref<J3MonthSpan>({ start: "2026-11", end: "2027-01" });
</script>

<template>
  <StateGrid single class="docs-month-work">
    <J3Cluster>
      <J3Select v-model="state" label="State" :options="states" />
      <J3Select v-model="surface" label="Surface" :options="surfaces" />
    </J3Cluster>
    <div
      :key="state"
      class="docs-state-render docs-state-render--hug docs-month-render"
      :style="{ background: backgrounds[surface] }"
    >
      <J3MonthPicker
        v-if="state === 'a span'"
        v-model="span"
        mode="span"
        label="Reporting span"
        data-j3-component="J3MonthPicker"
        data-j3-state="span"
      />
      <J3MonthPicker
        v-else
        label="Billing months"
        :model-value="state === 'empty' || state === 'invalid' ? [] : several"
        :error="state === 'invalid' ? 'Choose at least one month.' : ''"
        :disabled="state === 'disabled'"
        data-j3-component="J3MonthPicker"
        :data-j3-state="state === 'several chosen' ? 'chosen' : state"
        @update:model-value="several = [...$event]"
      />
    </div>
    <div class="docs-month-names">
      <J3ToggleButton
        v-for="name in states"
        :key="name"
        variant="tertiary"
        :model-value="name === state"
        @update:model-value="state = name"
      >
        {{ name }}
      </J3ToggleButton>
    </div>
  </StateGrid>
</template>

<style scoped>
.docs-month-work {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-month-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-month-names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8);
}
</style>
