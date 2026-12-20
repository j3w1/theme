<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav, type J3SidebarNavGroup, type J3SidebarNavValue } from "@j3w1/ui";

const page = ref<J3SidebarNavValue>("overview");
const view = ref<J3SidebarNavValue>("Labels");
const sections: J3SidebarNavGroup[] = [
  {
    id: "workspace", label: "Workspace", icon: "folder", items: [
      { caption: "Reports" },
      { label: "Overview", value: "overview", href: "#overview" },
      { label: "Releases", value: "releases", href: "#releases", count: 3 },
      { label: "Billing", value: "billing", disabled: true },
    ],
  },
  { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile", href: "#profile" }] },
];
</script>

<template>
  <div>
    <!-- Groups: give the nav a height to scroll it; scrollKey keeps its place and open groups per history entry. -->
    <J3SidebarNav v-model="page" label="Workspace" :groups="sections" scroll-key="workspace/sidebar" style="height: 240px" />
    <!-- A flat list of views. -->
    <J3SidebarNav v-model="view" label="Project" :items="['Labels', 'Orders', 'Receipts']" />
  </div>
</template>
