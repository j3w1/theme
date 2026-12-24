<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Checkbox } from "@j3w1/ui";

// The parent is mixed while some, not all, children are checked.
const files = ["tokens.css", "tokens.resolved.json", "digests.json"];
const picked = ref([true, true, false]);
const count = computed(() => picked.value.filter(Boolean).length);
const all = computed(() => count.value === files.length);
const some = computed(() => count.value > 0 && !all.value);

function setAll(value: boolean): void {
  picked.value = files.map(() => value);
}
</script>

<template>
  <div class="docs-check-group">
    <J3Checkbox :model-value="all" :indeterminate="some" :label="`All exports (${count} of 3)`" @update:model-value="setAll" />
    <J3Checkbox v-for="(file, index) in files" :key="file" v-model="picked[index]" :label="file" class="docs-check-child" />
  </div>
</template>

<style scoped>
.docs-check-group {
  display: grid;
  grid-auto-rows: 28px;
  align-items: center;
  justify-items: start;
}

.docs-check-child {
  margin-inline-start: var(--v5-size-space-20);
}
</style>
