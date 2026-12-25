<script setup lang="ts">
import { ref } from "vue";
import { J3Disclosure, J3SidebarNav, type J3SidebarNavItem, type J3SidebarNavValue } from "@j3w1/ui";

const open = ref(true);
const view = ref<J3SidebarNavValue>("Overview");
const items: J3SidebarNavItem[] = ["Overview", { label: "Releases", count: 3 }, { label: "Billing", disabled: true }];
</script>

<template>
  <J3Disclosure v-model:open="open" label="Workspace">
    <J3SidebarNav v-model="view" label="Workspace" :items="items" />
  </J3Disclosure>
</template>
