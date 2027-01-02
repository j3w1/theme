<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DockPanel, J3NavRail, J3Stack, J3Text, type J3NavRailItem, type J3NavRailValue } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const active = ref<J3NavRailValue>("inbox");
const panelOpen = ref(true);
const items: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 4, badgeTooltip: "4 waiting" },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "agents", label: "Agents", icon: "agents" },
];
const utilities: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];
</script>

<template>
  <Stage>
    <div class="shell-sample">
      <J3NavRail v-model="active" :items="items" :utility-items="utilities" mode="wide" />
      <div class="shell-main">
        <J3Stack :gap="8">
          <J3Text kind="h2" :text="`Destination: ${active}`" />
          <J3Text kind="small" text="Page content shrinks beside the docked inspector without overlapping." />
          <J3Button style="justify-self: start" @click="panelOpen = !panelOpen">
            {{ panelOpen ? "Hide inspector" : "Open inspector" }}
          </J3Button>
        </J3Stack>
      </div>
      <J3DockPanel v-model:open="panelOpen" title="Inspector" mode="docked" :width="240">
        <J3Text kind="small" text="Docked full height with zero margin and a quiet hairline edge." />
      </J3DockPanel>
    </div>
  </Stage>
</template>

<style scoped>
.shell-sample {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  inline-size: min(640px, 100%);
  block-size: 300px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.shell-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
  overflow: hidden;
}
</style>
