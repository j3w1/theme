<script setup lang="ts">
import { computed } from "vue";
import { J3Button, J3Code, J3Kbd, J3ShortcutsDialog, useHotkeys, type J3Shortcut } from "@j3w1/ui";

const registration = `useHotkeys([
  { keys: 'Ctrl+K', label: 'Command palette', run: openPalette },
  { keys: 'Ctrl+S', label: 'Save changes', run: save },
])`;

const { items, open } = useHotkeys([{ keys: "?", label: "Open shortcuts", run: show }]);
// The dialog closes on Escape by itself, so that row is added by hand.
const shortcuts = computed<J3Shortcut[]>(() => [...items.value, { label: "Dismiss", keys: ["Esc"] }]);

function show(): void {
  open.value = true;
}
</script>

<template>
  <J3Code lang="ts" label="ts" :text="registration" />
  <J3Button @click="open = true"><J3Kbd>?</J3Kbd> Keyboard shortcuts</J3Button>
  <J3ShortcutsDialog v-model:open="open" :items="shortcuts" />
  <small>The code shows an app’s shortcuts. This sample registers ? the same way, and the dialog lists it.</small>
</template>

<style scoped>
small {
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-text);
}
</style>
