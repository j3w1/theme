<script setup lang="ts">
import { ref } from "vue";
import { J3Tree, type J3TreeItem } from "@j3w1/ui";

const selection = ref<string | number>("tokens.css");
const openBranches = ref<Array<string | number>>(["packages", "ui", "docs"]);
const items: J3TreeItem[] = [
  {
    id: "packages",
    label: "packages",
    children: [{ id: "ui", label: "ui", children: ["J3Button.vue", "J3CopyButton.vue", "tokens.css"] }],
  },
  { id: "docs", label: "docs", children: ["index.md"] },
  "package.json",
];
</script>

<template>
  <J3Tree v-model="selection" v-model:expanded="openBranches" label="Evidence" :items="items" />
</template>
