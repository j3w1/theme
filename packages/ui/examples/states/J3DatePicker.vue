<script setup lang="ts">
import { ref, useTemplateRef, watch } from "vue";
import { J3Cluster, J3DatePicker, J3Select, J3ToggleButton } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const states = ["a date chosen", "empty", "focus-visible", "calendar open", "invalid", "disabled"];
const surfaces = ["canvas #000000", "surface #0d0707", "raised #0d0707"];
const backgrounds: Record<string, string> = {
  "canvas #000000": "var(--color-v5-canvas)",
  "surface #0d0707": "var(--color-v5-hover)",
  "raised #0d0707": "var(--color-v5-hover)",
};
const state = ref("a date chosen");
const surface = ref("canvas #000000");
const date = ref("2026-12-12");
const frame = useTemplateRef<HTMLElement>("frame");
watch(state, (name) => {
  if (name === "calendar open") frame.value?.querySelector<HTMLElement>(".j3-date-picker-trigger")?.click();
}, { flush: "post" });
</script>

<template>
  <StateGrid single class="docs-date-work">
    <J3Cluster>
      <J3Select v-model="state" label="State" :options="states" />
      <J3Select v-model="surface" label="Surface" :options="surfaces" />
    </J3Cluster>
    <div
      :key="state"
      ref="frame"
      class="docs-state-render docs-state-render--hug docs-date-render"
      :class="{ 'docs-state-render--focus': state === 'focus-visible' }"
      :style="{ background: backgrounds[surface] }"
    >
      <J3DatePicker
        label="Release date"
        :model-value="state === 'empty' ? '' : date"
        :error="state === 'invalid' ? 'Enter a valid date.' : ''"
        :disabled="state === 'disabled'"
        data-j3-component="J3DatePicker"
        :data-j3-state="state === 'a date chosen' ? 'chosen' : undefined"
        @update:model-value="date = $event"
      />
    </div>
    <div class="docs-date-names">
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
.docs-date-work {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-date-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-date-names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8);
}
</style>
