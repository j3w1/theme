<script setup lang="ts">
import { ref } from "vue";
import { J3EmptyState, J3FileBrowser } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const file = ref<string | number>("tokens.css");
const folder = ref<string | number>("styles");
</script>

<template>
  <StateGrid single>
    <div class="docs-state-unit">
      <small>Selected row</small>
      <div class="docs-state-render">
        <J3FileBrowser
          v-model="file"
          :items="[{ id: 'tokens.css', label: 'tokens.css' }, { id: 'styles.css', label: 'styles.css' }]"
          footer="2 items · 1 selected"
          data-j3-component="J3FileBrowser" data-j3-state="selected-row"
        >
          <template #detail>tokens.css · 18 KB · Dec 10 08:58</template>
        </J3FileBrowser>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty folder</small>
      <div class="docs-state-render">
        <J3FileBrowser v-model="folder" :items="[{ id: 'styles', label: 'styles' }]" footer="0 items">
          <template #detail><J3EmptyState title="Folder is empty" /></template>
        </J3FileBrowser>
      </div>
    </div>
  </StateGrid>
</template>
