<script setup lang="ts">
import { ref } from "vue";
import { J3WorkspaceSwitcher, type J3WorkspaceSwitcherItem } from "@j3w1/ui";

type Workspace = "work" | "trade";
const selection = ref<Workspace>("work");
const items: J3WorkspaceSwitcherItem<Workspace>[] = [
  { id: "work", label: "Workboard" },
  { id: "trade", label: "Trade · /trade" },
];
</script>

<template>
  <J3WorkspaceSwitcher v-model="selection" label="Workspace" :items="items" />
</template>
