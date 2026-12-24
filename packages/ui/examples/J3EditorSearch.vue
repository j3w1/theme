<script setup lang="ts">
import { ref } from "vue";
import { J3EditorSearch, J3Stack, type J3EditorSearchMode } from "@j3w1/ui";

const query = ref("radius");
const replacement = ref("border-radius");
const replaceOpen = ref(true);
const modes = ref<J3EditorSearchMode[]>(["Aa"]);
const index = ref(2);
const count = 12;

function step(delta: number): void {
  index.value = (index.value + count + delta) % count;
}
</script>

<template>
  <J3Stack class="bars">
    <strong>Find</strong>
    <J3EditorSearch
      v-model="query"
      :count="query ? count : 0"
      :index="index"
      :modes="modes"
      @options="modes = $event"
      @next="step(1)"
      @previous="step(-1)"
      @close="query = ''"
    />
    <strong>Replace</strong>
    <J3EditorSearch
      v-model="query"
      v-model:replace-text="replacement"
      v-model:replace-open="replaceOpen"
      :count="query ? count : 0"
      :index="index"
      :modes="modes"
      @options="modes = $event"
      @next="step(1)"
      @previous="step(-1)"
      @close="query = ''"
    />
  </J3Stack>
</template>

<style scoped>
/* The column may shrink, so a bar wraps inside its frame on phones. */
.bars {
  grid-template-columns: minmax(0, 1fr);
}

strong {
  color: var(--color-v5-rose);
  font-size: calc(0.884615rem * 0.8125);
}

strong:not(:first-child) {
  margin-top: 8px;
}
</style>
