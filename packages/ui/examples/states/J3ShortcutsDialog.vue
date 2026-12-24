<script setup lang="ts">
import { J3ShortcutsDialog, type J3Shortcut } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";

const all: J3Shortcut[] = [
  { label: "Search", keys: ["/"] },
  { label: "Save", keys: ["Ctrl", "S"] },
  { label: "Dismiss", keys: ["Esc"] },
];
const filtered: J3Shortcut[] = [{ label: "Save", keys: ["Ctrl", "S"] }];
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Grouped rows</small>
      <div class="docs-state-render">
        <Stage>
          <J3ShortcutsDialog open title="Shortcuts" :items="all" data-j3-component="J3ShortcutsDialog" data-j3-state="grouped" />
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Filtered match</small>
      <div class="docs-state-render">
        <Stage>
          <J3ShortcutsDialog open title="Shortcuts · “save”" :items="filtered" />
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>
