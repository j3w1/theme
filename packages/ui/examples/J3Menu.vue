<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Menu, type J3MenuEntry, type J3MenuItem } from "@j3w1/ui";

// The layers icon is in the full icon set, which draws in an app that installs the kit: app.use(J3w1UI).
const items: J3MenuEntry[] = [
  { label: "New file", value: "new", icon: "plus", keys: ["N"] },
  { label: "Duplicate", value: "duplicate", icon: "copy", keys: ["D"] },
  { label: "Export as", value: "export", icon: "layers", submenu: true },
  { divider: true },
  { label: "Archive (locked)", value: "archive", icon: "lock", disabled: true },
  { label: "Delete", value: "delete", icon: "close", danger: true },
];
const last = ref("");
function onSelect(item: J3MenuItem) {
  last.value = item.label;
}
</script>

<template>
  <J3Cluster>
    <J3Menu label="File" :items="items" @select="onSelect" />
    <small role="status">{{ last }}</small>
  </J3Cluster>
</template>
