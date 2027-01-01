<script setup lang="ts">
import { ref, useTemplateRef, watch } from "vue";
import { J3Cluster, J3DateRangePicker, J3Select, J3ToggleButton, type J3DateRangeValue } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const states = ["a range chosen", "empty", "choosing", "invalid", "disabled"];
const surfaces = ["canvas #000000", "surface #0d0707", "raised #0d0707"];
const backgrounds: Record<string, string> = {
  "canvas #000000": "var(--color-v5-canvas)",
  "surface #0d0707": "var(--color-v5-hover)",
  "raised #0d0707": "var(--color-v5-hover)",
};
const state = ref("a range chosen");
const surface = ref("canvas #000000");
const range = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-16" });
const frame = useTemplateRef<HTMLElement>("frame");
watch(state, (name) => {
  if (name === "choosing") {
    frame.value?.querySelector<HTMLElement>(".j3-date-range-picker-trigger")?.click();
    queueMicrotask(() => {
      frame.value?.querySelector<HTMLElement>('button.j3-date-picker-day[data-iso="2026-12-10"]')?.click();
    });
  }
}, { flush: "post" });
</script>

<template>
  <StateGrid single class="docs-date-range-work">
    <J3Cluster>
      <J3Select v-model="state" label="State" :options="states" />
      <J3Select v-model="surface" label="Surface" :options="surfaces" />
    </J3Cluster>
    <div
      :key="state"
      ref="frame"
      class="docs-state-render docs-state-render--hug docs-date-range-render"
      :style="{ background: backgrounds[surface] }"
    >
      <J3DateRangePicker
        label="Reporting period"
        :model-value="state === 'empty' ? { start: '', end: '' } : state === 'invalid' ? { start: '2026-12-16', end: '2026-12-10' } : range"
        :error="state === 'invalid' ? 'End date must be on or after start date.' : ''"
        :disabled="state === 'disabled'"
        data-j3-component="J3DateRangePicker"
        :data-j3-state="state === 'a range chosen' ? 'chosen' : state"
        @update:model-value="range = $event"
      />
    </div>
    <div class="docs-date-range-names">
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
.docs-date-range-work {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-date-range-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-date-range-names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8);
}
</style>
