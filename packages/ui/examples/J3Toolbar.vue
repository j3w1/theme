<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3LoadingIndicator, J3Toolbar, type J3ToolbarItem } from "@j3w1/ui";

const view = ref<string | number>("Whitespace");
const items: J3ToolbarItem[] = ["Undo", { label: "Redo", disabled: true }, "Wrap", "Whitespace"];
</script>

<template>
  <J3Cluster :gap="8">
    <J3Toolbar v-model="view" label="Editor" :items="items" />
    <J3LoadingIndicator label="Saving" />
  </J3Cluster>
</template>
