<script setup lang="ts">
import { computed, reactive } from "vue";
import { J3Menu, type J3MenuItem } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const preferences = reactive({ wrap: true, whitespace: false });
const items = computed<J3MenuItem[]>(() => [
  { label: "Word wrap", checked: preferences.wrap },
  { label: "Show whitespace", checked: preferences.whitespace },
]);

function toggle(item: J3MenuItem): void {
  const key = item.label === "Word wrap" ? "wrap" : "whitespace";
  preferences[key] = !preferences[key];
}
</script>

<template>
  <Stage class="docs-stage--panel">
    <J3Menu label="View" open :items="[{ label: 'Word wrap', checked: true }, { label: 'Show whitespace' }]" />
  </Stage>
  <J3Menu label="View" :items="items" @select="toggle" />
</template>
