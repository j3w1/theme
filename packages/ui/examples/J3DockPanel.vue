<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DockPanel, J3Stack, J3Text } from "@j3w1/ui";

const open = ref(true);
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
    <J3DockPanel v-model:open="open" title="Inspector" mode="docked" :width="280">
      <J3Text kind="small" text="Full-height docked surface on true black with zero margin." />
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
  min-block-size: 240px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.dock-demo-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
