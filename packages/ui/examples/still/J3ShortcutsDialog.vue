<script setup lang="ts">
import { J3ShortcutsDialog, type J3Shortcut } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const shortcuts: J3Shortcut[] = [
  { label: "Open command palette", keys: ["Ctrl", "K"] },
  { label: "Find in editor", keys: ["Ctrl", "F"] },
  { label: "Save active panel", keys: ["Ctrl", "S"] },
  { label: "Dismiss overlay", keys: ["Esc"] },
];
</script>

<template>
  <Stage class="docs-stage--above">
    <J3ShortcutsDialog open :items="shortcuts" />
  </Stage>
</template>
