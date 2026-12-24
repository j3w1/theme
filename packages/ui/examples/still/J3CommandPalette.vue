<script setup lang="ts">
import { J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const commands: J3CommandPaletteItem[] = [
  { label: "Go to Tokens", group: "Navigation", icon: "arrow", details: "Foundations › Tokens", shortcut: ["G", "T"] },
  { label: "Go to Components", group: "Navigation", icon: "arrow", details: "All 153 components", shortcut: ["G", "C"] },
  { label: "Copy install command", group: "Actions", icon: "copy", details: "pnpm add @j3w1/ui", shortcut: ["Ctrl", "C"] },
  { label: "Open Terminal scheme", group: "Actions", icon: "terminal", details: "16 ANSI colours", shortcut: ["G", "A"] },
];
</script>

<template>
  <Stage class="docs-palette-still">
    <J3CommandPalette open title="Commands" :items="commands" />
  </Stage>
</template>

<style>
.docs-palette-still {
  grid-template-columns: minmax(0, 420px);
}
</style>
