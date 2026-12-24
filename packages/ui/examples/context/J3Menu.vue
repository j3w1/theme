<script setup lang="ts">
import { computed, reactive } from "vue";
import { J3Menu, type J3MenuItem } from "@j3w1/ui";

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
  <J3Menu label="View" :items="items" @select="toggle" />
</template>
