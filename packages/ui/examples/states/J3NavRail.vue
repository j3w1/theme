<script setup lang="ts">
import { J3NavRail, type J3NavRailItem } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";

const items: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 2 },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
];
const utilities: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Wide rail (76 px)</small>
      <div class="docs-state-render">
        <Stage>
          <div class="rail-box">
            <J3NavRail model-value="inbox" :items="items" :utility-items="utilities" mode="wide" />
          </div>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Fold rail (60 px)</small>
      <div class="docs-state-render">
        <Stage>
          <div class="rail-box">
            <J3NavRail model-value="work" :items="items" :utility-items="utilities" mode="fold" />
          </div>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Phone bottom strip (52 px)</small>
      <div class="docs-state-render">
        <Stage>
          <div class="strip-box">
            <J3NavRail model-value="inbox" :items="items" :utility-items="utilities" mode="bottom" />
          </div>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.rail-box {
  display: grid;
  block-size: 260px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.strip-box {
  inline-size: min(320px, 100%);
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}
</style>
