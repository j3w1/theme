<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const sections: J3CommandPaletteItem[] = [
  { label: "Colour roles", group: "Foundations", icon: "arrow", details: "Tokens › Colour", shortcut: ["G", "C"] },
  { label: "Scrollbar spec", group: "Foundations", icon: "arrow", details: "Tokens › Scroll", shortcut: ["G", "S"] },
];
const commands: J3CommandPaletteItem[] = [
  ...sections,
  { label: "Copy link", group: "Actions", icon: "copy", shortcut: ["Ctrl", "C"] },
];
const open = ref(false);
const status = ref("");

function run(item: J3CommandPaletteItem): void {
  status.value = typeof item === "object" ? item.label ?? "" : String(item);
}
</script>

<template>
  <Stage>
    <J3CommandPalette open title="Commands" :items="sections" />
  </Stage>
  <J3Button @click="open = true">Find a command</J3Button>
  <J3CommandPalette v-model:open="open" title="Commands" :items="commands" @select="run" />
  <small v-if="status" role="status">{{ status }}</small>
</template>
