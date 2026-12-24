<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { J3SearchField } from "@j3w1/ui";

const query = ref("scrollbar");
// A result is pending until the first refresh finishes.
const busy = ref(true);
const status = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function refresh(): void {
  clearTimeout(timer);
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    status.value = "Results refreshed";
  }, 800);
}
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <J3SearchField
    v-model="query"
    label="Search tokens"
    placeholder="Search tokens"
    :loading="query.length > 0 && busy"
    @update:model-value="refresh"
  />
  <small v-if="status" role="status">{{ status }}</small>
</template>
