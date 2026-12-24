<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { J3Button, J3Code, J3Kbd, J3ShortcutsDialog, type J3Shortcut } from "@j3w1/ui";

const registration = `useHotkeys([
  { group: 'Navigation', keys: 'Ctrl+K', label: 'Command palette', run: openPalette },
  { group: 'Editor', keys: 'Ctrl+S', label: 'Save changes', run: save },
])`;
const shortcuts: J3Shortcut[] = [
  { label: "Open shortcuts", keys: ["?"] },
  { label: "Dismiss", keys: ["Esc"] },
];
const open = ref(false);

function onKey(event: KeyboardEvent): void {
  const target = event.target;
  if (event.key !== "?" || (target instanceof Element && target.matches("input, textarea"))) return;
  if (!document.querySelector("dialog[open]")) open.value = true;
}

onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <J3Code lang="ts" label="ts" :text="registration" />
  <J3Button @click="open = true"><J3Kbd>?</J3Kbd> Keyboard shortcuts</J3Button>
  <J3ShortcutsDialog v-model:open="open" :items="shortcuts" />
  <small>The local useHotkeys example registers this page’s scope. The helper is not exported by the bundle.</small>
</template>

<style scoped>
small {
  line-height: calc(1.230769rem * 0.8125);
}
</style>
