<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3Select, J3ToggleButton, type J3ButtonVariant } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const states = ["default", "hover", "focus-visible", "pressed", "disabled", "loading"];
const variants = ["default", "secondary", "tertiary", "destructive"];
const widths = ["box 420", "box 240", "box 160"];
const surfaces = ["canvas #000000", "surface #0d0707", "raised #0d0707", "overlay #0d0707"];

const state = ref("default");
const variant = ref("default");
const width = ref("box 420");
const surface = ref("canvas #000000");

const buttonVariants: Record<string, J3ButtonVariant> = {
  default: "primary",
  secondary: "secondary",
  tertiary: "tertiary",
  destructive: "danger",
};
const held: Record<string, string> = {
  hover: "docs-state-render--hover",
  "focus-visible": "docs-state-render--focus",
  pressed: "docs-state-render--pressed",
};
const boxStyle = computed(() => ({
  width: `${width.value.split(" ")[1]}px`,
  background: surface.value.startsWith("canvas") ? "var(--color-v5-canvas)" : "var(--color-v5-hover)",
}));
</script>

<template>
  <StateGrid single class="state-work">
    <J3Cluster>
      <J3Select v-model="state" label="State" :options="states" />
      <J3Select v-model="variant" label="Variant" :options="variants" />
      <J3Select v-model="width" label="Width" :options="widths" />
      <J3Select v-model="surface" label="Surface" :options="surfaces" />
    </J3Cluster>
    <div :key="state" class="docs-state-render docs-state-render--hug state-box" :class="held[state]" :style="boxStyle">
      <J3Button
        :variant="buttonVariants[variant]"
        :loading="state === 'loading'"
        :disabled="state === 'disabled'"
        data-j3-component="J3Button"
        data-j3-state="alone-primary-rest"
      >Save changes</J3Button>
    </div>
    <J3Cluster :gap="8">
      <J3ToggleButton
        v-for="name in states"
        :key="name"
        variant="tertiary"
        :model-value="name === state"
        @update:model-value="state = name"
      >{{ name }}</J3ToggleButton>
    </J3Cluster>
  </StateGrid>
</template>

<style scoped>
.state-work {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-12);
  min-width: 0;
  padding: var(--v5-size-space-10);
  background: var(--color-v5-surface);
  border: 1px solid var(--color-v5-line);
}

.state-box {
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}
</style>
