<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Kbd, J3ShortcutsDialog, type J3Shortcut } from "@j3w1/ui";

const visible = ref(false);

const shortcuts: J3Shortcut[] = [
  { label: "Keyboard shortcuts", keys: ["?"] },
  { label: "Open command palette", keys: ["Ctrl", "K"] },
  { label: "Find in editor", keys: ["Ctrl", "F"] },
  { label: "Save active panel", keys: ["Ctrl", "S"] },
  { label: "Dismiss overlay", keys: ["Esc"] },
];
</script>

<template>
  <J3Button @click="visible = true"><J3Kbd>?</J3Kbd> Keyboard shortcuts</J3Button>
  <J3ShortcutsDialog v-model:open="visible" :items="shortcuts" />
</template>
