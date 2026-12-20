<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";

const visible = ref(false);
const lastSelected = ref("");

const commands: J3CommandPaletteItem[] = [
  { label: "Colour roles", group: "Foundations", icon: "arrow", details: "Tokens › Colour", shortcut: ["G", "C"] },
  { label: "Scrollbar spec", group: "Foundations", icon: "arrow", details: "Tokens › Scroll", shortcut: ["G", "S"] },
  { label: "Copy link", group: "Actions", icon: "copy", shortcut: ["Ctrl", "C"] },
];

function runCommand(item: J3CommandPaletteItem): void {
  lastSelected.value = typeof item === "object" ? (item.label ?? "") : String(item);
}
</script>

<template>
  <J3Button @click="visible = true">Open commands</J3Button>
  <J3CommandPalette
    v-model:open="visible"
    title="Commands"
    :items="commands"
    @select="runCommand"
  />
  <span v-if="lastSelected">Selected: {{ lastSelected }}</span>
</template>
