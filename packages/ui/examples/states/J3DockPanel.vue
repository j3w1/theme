<script setup lang="ts">
import { J3DockPanel, J3Text } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Docked right</small>
      <div class="docs-state-render">
        <Stage>
          <div class="dock-frame dock-frame--right">
            <div class="dock-content">
              <J3Text kind="small" text="Page" />
            </div>
            <J3DockPanel open side="right" mode="docked" title="Details" :width="180">
              <J3Text kind="small" text="Docked right" />
            </J3DockPanel>
          </div>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Docked left</small>
      <div class="docs-state-render">
        <Stage>
          <div class="dock-frame dock-frame--left">
            <J3DockPanel open side="left" mode="docked" title="Outline" :width="180">
              <J3Text kind="small" text="Docked left" />
            </J3DockPanel>
            <div class="dock-content">
              <J3Text kind="small" text="Page" />
            </div>
          </div>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.dock-frame {
  display: grid;
  inline-size: min(320px, 100%);
  block-size: 140px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.dock-frame--right {
  grid-template-columns: minmax(0, 1fr) auto;
}

.dock-frame--left {
  grid-template-columns: auto minmax(0, 1fr);
}

.dock-content {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
