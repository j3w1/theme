<script setup lang="ts">
import { ref } from "vue";
import { J3Text, J3Tree, type J3TreeItem } from "@j3w1/ui";

const files: J3TreeItem[] = [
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
const selected = ref<string | number>();
const expanded = ref<Array<string | number>>(["release"]);

function labelOf(item: J3TreeItem): string {
  return typeof item === "object" ? item.label ?? "" : String(item);
}
</script>

<template>
  <J3Tree v-model="selected" v-model:expanded="expanded" :items="files">
    <template #item="{ item }">
      <J3Text :text="labelOf(item)" />
    </template>
  </J3Tree>
</template>
