<script setup lang="ts">
import { ref } from "vue";
import { J3NavRail, J3Text, type J3NavRailItem, type J3NavRailValue } from "@j3w1/ui";

const active = ref<J3NavRailValue>("inbox");
const items: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 3, badgeTooltip: "3 waiting" },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "agents", label: "Agents", icon: "agents" },
];
const utilities: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];
</script>

<template>
  <div class="rail-demo">
    <J3NavRail v-model="active" :items="items" :utility-items="utilities" mode="wide" />
    <div class="rail-demo-main">
      <J3Text kind="small" :text="`Current destination: ${active}`" />
    </div>
  </div>
</template>

<style scoped>
.rail-demo {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  min-block-size: 320px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.rail-demo-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
