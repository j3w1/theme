<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav, type J3SidebarNavGroup, type J3SidebarNavValue } from "@j3w1/ui";

const page = ref<J3SidebarNavValue>("Overview");
const sections: J3SidebarNavGroup[] = [
  {
    id: "work", label: "Workspace", icon: "folder", items: [
      { caption: "Reports" },
      { label: "Overview", value: "Overview" },
      { label: "Releases", value: "Releases", count: 3 },
      { label: "Billing", value: "Billing", disabled: true },
    ],
  },
  { id: "account", label: "Settings", open: false, items: ["Profile", "Keys"] },
];
</script>

<template>
  <!-- Give a long nav a height to scroll it, and a scroll-key to keep its place per history entry. -->
  <J3SidebarNav v-model="page" label="Workspace" :groups="sections" />
</template>
