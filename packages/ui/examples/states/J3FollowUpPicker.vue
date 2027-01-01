<script setup lang="ts">
import { ref, useTemplateRef, watch } from "vue";
import { J3Cluster, J3FollowUpPicker, J3Select, J3ToggleButton, type J3FollowUpValue } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const states = [
  "chosen",
  "empty",
  "overdue",
  "quick choices open",
  "exact date and time",
  "focus-visible",
  "invalid",
  "disabled",
];
const surfaces = ["canvas #000000", "surface #0d0707", "raised #0d0707"];
const backgrounds: Record<string, string> = {
  "canvas #000000": "var(--color-v5-canvas)",
  "surface #0d0707": "var(--color-v5-hover)",
  "raised #0d0707": "var(--color-v5-hover)",
};
const state = ref("chosen");
const surface = ref("canvas #000000");
const chosen = ref<J3FollowUpValue | null>({ date: "2026-01-02", time: "09:00" });
const frame = useTemplateRef<HTMLElement>("frame");

watch(
  state,
  (name) => {
    if (name === "quick choices open" || name === "exact date and time") {
      frame.value?.querySelector<HTMLElement>(".j3-follow-up-picker-trigger")?.click();
      if (name === "exact date and time") {
        setTimeout(() => {
          frame.value?.querySelector<HTMLElement>(".j3-follow-up-picker-custom-btn")?.click();
        }, 0);
      }
    }
  },
  { flush: "post" },
);

function valueForState(): J3FollowUpValue | null {
  if (state.value === "empty") return null;
  if (state.value === "overdue") return { date: "2025-12-31", time: "16:00" };
  return chosen.value;
}
</script>

<template>
  <StateGrid single class="docs-follow-up-work">
    <J3Cluster>
      <J3Select v-model="state" label="State" :options="states" />
      <J3Select v-model="surface" label="Surface" :options="surfaces" />
    </J3Cluster>
    <div
      :key="state"
      ref="frame"
      class="docs-state-render docs-state-render--hug docs-follow-up-render"
      :class="{ 'docs-state-render--focus': state === 'focus-visible' }"
      :style="{ background: backgrounds[surface] }"
    >
      <J3FollowUpPicker
        label="Follow-up"
        now="2026-01-01T10:30"
        :model-value="valueForState()"
        :error="state === 'invalid' ? 'Choose a follow-up time.' : ''"
        :disabled="state === 'disabled'"
        data-j3-component="J3FollowUpPicker"
        :data-j3-state="state"
        @update:model-value="chosen = $event"
      />
    </div>
    <div class="docs-follow-up-names">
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
.docs-follow-up-work {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-follow-up-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-follow-up-names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-8);
}
</style>
