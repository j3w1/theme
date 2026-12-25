<script setup lang="ts">
import { J3Drawer, J3Text } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Right side (320 px)</small>
      <div class="docs-state-render">
        <Stage class="frames">
          <div class="side side--right">
            <div class="pane">
              <J3Drawer open title="Right" data-j3-component="J3Drawer" data-j3-state="rightSide">
                <J3Text kind="small" text="320 px" />
              </J3Drawer>
            </div>
          </div>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Left side (320 px)</small>
      <div class="docs-state-render">
        <Stage class="frames">
          <div class="side">
            <div class="pane">
              <J3Drawer open side="left" title="Left">
                <J3Text kind="small" text="320 px" />
              </J3Drawer>
            </div>
          </div>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.side {
  display: flex;
  width: min(200px, 100%);
  min-height: 96px;
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.side--right {
  justify-content: flex-end;
}

.pane {
  display: grid;
  width: 120px;
}

/* As on v1.38's page: on touch the frame is as wide as its sample, past the 300 px of an open dialog. */
@media (pointer: coarse) {
  .docs-state-render > .frames.docs-stage {
    grid-template-columns: minmax(0, 1fr);
  }

  .side {
    width: 100%;
  }
}
</style>
