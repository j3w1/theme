<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav } from "@j3w1/ui";

const selected = ref<string | number>("Labels");
</script>

<template>
  <J3SidebarNav v-model="selected" label="Project" :items="['Labels', 'Orders', 'Receipts']" />
</template>
