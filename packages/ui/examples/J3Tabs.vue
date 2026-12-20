<script setup lang="ts">
import { ref } from "vue";
import { J3Provider, J3Tabs } from "@j3w1/ui";

const tab = ref<string | number>("General");
const items = [
  { label: "General", icon: "forms", count: 3 },
  { label: "Appearance", icon: "grid", count: 12 },
  { label: "Keys", icon: "keyboard", count: 8 },
];
</script>

<template>
  <J3Provider>
    <J3Tabs v-model="tab" label="Settings" :items="items" />
  </J3Provider>
</template>
