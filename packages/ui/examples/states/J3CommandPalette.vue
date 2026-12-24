<script setup lang="ts">
import { J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";

const matches: J3CommandPaletteItem[] = [
  { label: "Open tokens", group: "Foundations", icon: "arrow", details: "Foundations › Tokens", shortcut: ["↵"] },
];
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Active match</small>
      <div class="docs-state-render">
        <Stage class="docs-stage--wide">
          <J3CommandPalette open title="Commands" :items="matches" data-j3-component="J3CommandPalette" data-j3-state="activeMatch" />
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty results</small>
      <div class="docs-state-render">
        <Stage class="docs-stage--wide">
          <J3CommandPalette open title="Commands" :items="[]" />
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>
