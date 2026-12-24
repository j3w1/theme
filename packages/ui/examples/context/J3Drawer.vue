<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Drawer, J3Link, J3List, J3Stack, J3Switch, J3Text } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const fromLeft = ref(true);
const open = ref(false);
const orders = [
  { id: "R14", label: "Red labels", count: 18, state: "review", time: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", time: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", time: "Dec 11" },
  { id: "R17", label: "Return labels", count: 6, state: "failed", time: "Dec 11" },
  { id: "R18", label: "Receipt rolls", count: 21, state: "ok", time: "Dec 10" },
];
</script>

<template>
  <Stage>
    <div class="pair">
      <div class="pane">
        <J3Drawer open side="left" title="Navigation">
          <J3Stack :gap="4">
            <J3Link href="/theme/tokens/" label="Foundations" />
            <J3Link href="/theme/components/" label="Components" />
          </J3Stack>
        </J3Drawer>
      </div>
      <div class="pane">
        <J3Drawer open title="Inspector">
          <J3Text kind="small" text="320 px default" />
        </J3Drawer>
      </div>
    </div>
  </Stage>
  <J3Cluster>
    <J3Switch v-model="fromLeft" label="Open from the left" />
    <J3Button @click="open = true">Inspect orders</J3Button>
  </J3Cluster>
  <J3Drawer v-model:open="open" :side="fromLeft ? 'left' : 'right'" title="Orders">
    <J3List :items="orders" />
  </J3Drawer>
</template>

<style scoped>
.pair {
  display: flex;
  justify-content: space-between;
  gap: var(--v5-size-space-8);
  justify-self: stretch;
  max-width: 540px;
  min-height: 210px;
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.pane {
  display: grid;
  width: min(150px, 45%);
}

/* "Navigation" and the cross need 4 px more than "Inspector", or the word breaks. */
.pane:first-child {
  width: min(154px, 47%);
}

@media (max-width: 600px) {
  .pair {
    flex-wrap: wrap;
  }

  .pane {
    width: 100%;
  }
}
</style>
