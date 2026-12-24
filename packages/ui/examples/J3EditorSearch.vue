<script setup lang="ts">
import { ref } from "vue";
import { J3EditorSearch, J3Stack, J3Text, type J3EditorSearchMode } from "@j3w1/ui";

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
  <J3Stack>
    <J3Text kind="strong" text="Find" />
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
    <J3Text kind="strong" text="Replace" />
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
