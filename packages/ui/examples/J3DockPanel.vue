<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DockPanel, J3Stack, J3Text, type J3TabsItem } from "@j3w1/ui";

const open = ref(true);
const activeTab = ref<string | number>("details");
const index = ref(1);
const total = 4;
const tabs: J3TabsItem[] = [
  { value: "details", label: "Details" },
  { value: "activity", label: "Activity" },
  { value: "files", label: "Files" },
];
</script>

<template>
  <div class="dock-demo">
    <div class="dock-demo-main">
      <J3Stack :gap="8">
        <J3Text kind="small" text="Main workspace content shrinks beside the docked panel." />
        <J3Button style="justify-self: start" @click="open = !open">
          {{ open ? "Close inspector" : "Open inspector" }}
        </J3Button>
      </J3Stack>
    </div>
    <J3DockPanel
      v-model:open="open"
      v-model:active-tab="activeTab"
      title="Inspector"
      mode="docked"
      :width="320"
      :tabs="tabs"
      :can-prev="index > 0"
      :can-next="index < total - 1"
      :item-index="index"
      :item-total="total"
      @prev="index = Math.max(0, index - 1)"
      @next="index = Math.min(total - 1, index + 1)"
    >
      <J3Text kind="small" :text="`Section: ${activeTab} · Item ${index + 1} of ${total}`" />
      <template #footer="{ close }">
        <J3Button variant="tertiary" @click="close">Done</J3Button>
      </template>
    </J3DockPanel>
  </div>
</template>

<style scoped>
.dock-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  min-block-size: 260px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.dock-demo-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
