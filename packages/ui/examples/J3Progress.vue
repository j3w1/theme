<script setup lang="ts">
import { ref } from "vue";
import { J3Progress, J3Stack, type J3ProgressItem } from "@j3w1/ui";

const items = ref<J3ProgressItem[]>([
  { id: "a", label: "index.js", state: "sent" },
  { id: "b", label: "styles.css", state: "sending" },
  { id: "c", label: "tokens.css", state: "failed" },
]);

function retryItem(target: J3ProgressItem) {
  items.value = items.value.map(item => (item.id === target.id ? { ...item, state: "sending" } : item));
}
</script>

<template>
  <J3Stack :gap="16">
    <J3Progress caption="Packing @j3w1/ui tarball" label="Packing release" :value="68" />
    <J3Progress caption="Indeterminate" label="Working" />
    <J3Progress label="uploaded" :items="items" @retry="retryItem" />
  </J3Stack>
</template>
