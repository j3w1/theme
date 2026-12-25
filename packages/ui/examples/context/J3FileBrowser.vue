<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Icon } from "@j3w1/ui";

const files = [
  { name: "theme.css", size: 42, icon: "file" },
  { name: "tokens.css", size: 18, icon: "file" },
  { name: "components.js", size: 236, icon: "code" },
];
const selected = ref(["tokens.css"]);
const total = computed(() => files.filter((file) => selected.value.includes(file.name)).reduce((sum, file) => sum + file.size, 0));

function toggle(name: string): void {
  selected.value = selected.value.includes(name) ? selected.value.filter((other) => other !== name) : [...selected.value, name];
}
</script>

<template>
  <div class="view">
    <div class="files" role="group" aria-label="Files">
      <button
        v-for="file in files"
        :key="file.name"
        type="button"
        class="tile"
        :aria-pressed="selected.includes(file.name)"
        @click="toggle(file.name)"
      >
        <span class="check" aria-hidden="true"><J3Icon v-if="selected.includes(file.name)" name="check" :size="12" /></span>
        <J3Icon :name="file.icon" :size="28" />
        <strong>{{ file.name }}</strong>
        <small>{{ file.size }} KB</small>
      </button>
    </div>
    <footer class="summary" role="status">
      {{ files.length }} items · {{ selected.length }} selected {{ selected.length === 1 ? "item" : "items" }}<template v-if="selected.length"> · {{ total }} KB</template>
    </footer>
  </div>
</template>

<style scoped>
.view {
  display: grid;
  border: 1px solid var(--color-v5-line);
}

.files {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-12);
}

.tile {
  position: relative;
  display: grid;
  gap: var(--v5-size-space-4);
  justify-items: center;
  padding: var(--v5-size-space-12) var(--v5-size-space-8) var(--v5-size-space-8);
  border: 1px solid transparent;
  background: none;
  color: var(--color-v5-text);
  font: inherit;
  font-size: var(--v5-type-font-ui);
  cursor: pointer;
}

@media (hover: hover) {
  .tile:hover {
    background: var(--color-v5-hover);
  }
}

.tile[aria-pressed="true"] {
  border-color: var(--color-v5-active);
  background: var(--color-v5-select);
  color: var(--color-v5-heading);
}

.tile:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: 2px;
}

.tile small,
.summary {
  color: var(--color-v5-rose);
}

.tile strong {
  font-size: 0.75rem;
  line-height: 1.2rem;
}

.tile[aria-pressed="true"] strong {
  color: var(--color-v5-heading);
}

.tile small {
  line-height: 1rem;
}

.check {
  position: absolute;
  top: 4px;
  left: 4px;
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1px solid var(--color-v5-control);
}

.tile[aria-pressed="true"] .check {
  border-color: var(--color-v5-active);
  background: var(--color-v5-primary);
  color: var(--color-v5-bright);
}

.summary {
  padding: var(--v5-size-space-4) var(--v5-size-space-12);
  border-top: 1px solid var(--color-v5-line);
  font-size: 0.75rem;
  line-height: 1.2rem;
}
</style>
