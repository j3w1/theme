<script setup lang="ts">
import { J3Menu, type J3MenuEntry } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const items: J3MenuEntry[] = [
  { label: "New file", icon: "plus", keys: ["N"] },
  { label: "Duplicate", icon: "copy", keys: ["D"] },
  { label: "Export as", icon: "layers", submenu: true },
  { divider: true },
  { label: "Archive (locked)", icon: "lock", disabled: true },
  { label: "Delete", icon: "close", danger: true },
];
</script>

<template>
  <Stage class="docs-stage--panel docs-stage--flush docs-stage--desktop">
    <J3Menu label="File" open :items="items" />
  </Stage>
</template>
