<script setup lang="ts">
import { ref } from "vue";
import { J3Provider, J3Tree, type J3TreeItem } from "@j3w1/ui";

const selection = ref<string | number>("draft");
const openBranches = ref<Array<string | number>>(["release"]);
const items: J3TreeItem[] = [
  {
    id: "release",
    label: "Release notes",
    children: [
      { id: "draft", label: "draft.md" },
      { id: "final", label: "signed.md" },
    ],
  },
  { id: "report", label: "checks.json" },
];
</script>

<template>
  <J3Provider>
    <J3Tree
      v-model="selection"
      v-model:expanded="openBranches"
      label="Evidence"
      :items="items"
    />
  </J3Provider>
</template>
