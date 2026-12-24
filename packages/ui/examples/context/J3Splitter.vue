<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Splitter } from "@j3w1/ui";

const split = ref(40);

// Only on the handle: a double-click on a word in a pane selects that word.
function reset(event: MouseEvent): void {
  if (event.target instanceof Element && event.target.closest("[role='separator']")) split.value = 40;
}
</script>

<template>
  <J3Splitter v-model="split" @dblclick="reset">
    <template #first>Files</template>
    <template #second>Selected {{ split }}%</template>
  </J3Splitter>
  <J3Button @click="split = 40">Reset split</J3Button>
</template>
