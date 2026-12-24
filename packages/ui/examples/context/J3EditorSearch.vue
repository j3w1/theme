<script setup lang="ts">
import { computed, ref } from "vue";
import { J3EditorSearch } from "@j3w1/ui";

const query = ref("j3-prog");
const replacement = ref("j3-progress");
const index = ref(1);
const source = ref(Array.from({ length: 9 }, (_, item) => `.j3-prog-${item + 1}`).join(" "));
const count = computed(() => (query.value ? source.value.split(query.value).length - 1 : 0));

function step(delta: number): void {
  if (count.value) index.value = (index.value + count.value + delta) % count.value;
}

function replace(): void {
  if (!count.value) return;
  const parts = source.value.split(query.value);
  const at = Math.min(count.value - 1, index.value) + 1;
  source.value = parts.slice(0, at).join(query.value) + replacement.value + parts.slice(at).join(query.value);
  index.value = 0;
}

function replaceAll(): void {
  if (query.value) source.value = source.value.replaceAll(query.value, replacement.value);
  index.value = 0;
}

function close(): void {
  query.value = "";
  index.value = 0;
}
</script>

<template>
  <J3EditorSearch
    v-model="query"
    v-model:replace-text="replacement"
    replace-open
    :modes="['Aa']"
    :count="count"
    :index="index"
    @next="step(1)"
    @previous="step(-1)"
    @replace="replace"
    @replace-all="replaceAll"
    @close="close"
  />
</template>
