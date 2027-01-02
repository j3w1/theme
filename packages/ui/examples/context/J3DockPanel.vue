<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3DockPanel, J3List, J3Stack, J3Switch, J3Text } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const open = ref(true);
const fromLeft = ref(false);
const items = [
  { id: "T1", label: "Rail layout", count: 4, state: "ok", time: "Now" },
  { id: "T2", label: "Docked panel", count: 2, state: "review", time: "2m" },
  { id: "T3", label: "Phone strip", count: 1, state: "queued", time: "8m" },
];
</script>

<template>
  <Stage>
    <div class="dock-context" :class="fromLeft ? 'dock-context--left' : 'dock-context--right'">
      <J3DockPanel v-if="fromLeft" v-model:open="open" side="left" mode="docked" title="Queue" :width="220">
        <J3List :items="items" />
      </J3DockPanel>
      <div class="dock-context-main">
        <J3Stack :gap="8">
          <J3Text kind="small" text="Toggle side or press Escape to close and return focus." />
          <J3Cluster :gap="8">
            <J3Switch v-model="fromLeft" label="Dock on left" />
            <J3Button @click="open = !open">{{ open ? "Close panel" : "Open panel" }}</J3Button>
          </J3Cluster>
        </J3Stack>
      </div>
      <J3DockPanel v-if="!fromLeft" v-model:open="open" side="right" mode="docked" title="Queue" :width="220">
        <J3List :items="items" />
      </J3DockPanel>
    </div>
  </Stage>
</template>

<style scoped>
.dock-context {
  display: grid;
  inline-size: min(600px, 100%);
  block-size: 240px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.dock-context--right {
  grid-template-columns: minmax(0, 1fr) auto;
}

.dock-context--left {
  grid-template-columns: auto minmax(0, 1fr);
}

.dock-context-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
