<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";

const visible = ref(false);
const picked = ref("");
const orders: J3CommandPaletteItem[] = [
  { value: "R14", label: "Red labels" },
  { value: "R15", label: "Packing slips" },
  { value: "R16", label: "Shelf markers" },
  { value: "R17", label: "Return labels" },
  { value: "R18", label: "Receipt rolls" },
];

function open(item: J3CommandPaletteItem): void {
  picked.value = typeof item === "object" ? String(item.label) : String(item);
}
</script>

<template>
  <J3Button @click="visible = true">Open preview</J3Button>
  <J3CommandPalette v-model:open="visible" title="Open an order" :items="orders" @select="open" />
  <small v-if="picked" role="status">{{ picked }}</small>
</template>
