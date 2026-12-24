<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { J3Avatar, J3Button, J3LoadingIndicator, J3Match, J3Select, type J3SelectItem, type J3SelectOption } from "@j3w1/ui";

const swatches: J3SelectOption<string>[] = [
  { value: "1: terminal", label: "1: terminal" },
  { value: "2: editor", label: "2: editor" },
  { value: "3: browser", label: "3: browser" },
  { value: "4: embedded", label: "4: embedded" },
];
const inks: Record<string, string> = {
  "1: terminal": "var(--color-v5-danger)",
  "2: editor": "var(--color-v5-green)",
  "3: browser": "var(--color-v5-callout-warning)",
  "4: embedded": "var(--color-v5-status-info)",
};
const workspace = ref("2: editor");
const supplier = ref("Lin");
const busy = ref(false);
const status = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function text(option: J3SelectItem): string {
  return typeof option === "object" ? String(option.label ?? option.value ?? "") : String(option);
}
function refresh(): void {
  clearTimeout(timer);
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    status.value = "Suppliers refreshed";
  }, 800);
}
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <div class="docs-select-example">
    <div class="docs-select-swatches">
      <J3Select v-model="workspace" label="Workspace" searchable :options="swatches">
        <template #option="{ option, query }">
          <span class="docs-swatch" :style="{ background: inks[text(option)] }" />
          <J3Match :text="text(option)" :query="query" />
        </template>
      </J3Select>
    </div>
    <div class="docs-select-remote">
      <J3LoadingIndicator size="sm" label="Loading remote options" />
      <J3Select v-model="supplier" :options="['Yu', 'Lin', 'Ming']" label="Select a supplier" searchable :disabled="busy">
        <template #option="{ option, query }">
          <J3Avatar :name="text(option)" :size="20" />
          <J3Match :text="text(option)" :query="query" />
        </template>
      </J3Select>
      <J3Button :loading="busy" @click="refresh">Refresh options</J3Button>
    </div>
  </div>
  <small v-if="status" role="status">{{ status }}</small>
</template>

<style scoped>
.docs-select-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-20);
  align-items: flex-start;
}

.docs-select-swatches {
  width: 220px;
  max-width: 100%;
}

.docs-select-remote {
  display: grid;
  gap: var(--v5-size-space-8);
  justify-items: start;
}

.docs-swatch {
  display: inline-block;
  flex: none;
  width: 10px;
  height: 10px;
  margin-inline-end: var(--v5-size-space-8);
  vertical-align: -1px;
}
</style>
