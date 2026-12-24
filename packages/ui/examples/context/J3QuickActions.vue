<script setup lang="ts">
import { J3QuickActions, type J3QuickActionItem } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";

const actions: readonly J3QuickActionItem[] = [
  { id: "add", label: "Add", icon: "add", tone: "in" },
  { id: "send", label: "Send", icon: "send", tone: "out" },
  { id: "request", label: "Request", icon: "request", tone: "in" },
];
</script>

<template>
  <ExampleGroup caption="Three common actions">
    <J3QuickActions :items="actions" />
  </ExampleGroup>
</template>
