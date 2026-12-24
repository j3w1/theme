<script setup lang="ts">
import { ref } from "vue";
import { J3SettingsPanel, J3Switch } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import Stage from "../parts/Stage.vue";

const updates = ref(true);
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Clean</small>
      <div class="docs-state-render">
        <J3SettingsPanel title="Notifications" :unsaved="0" data-j3-component="J3SettingsPanel" data-j3-state="clean">
          <J3Switch v-model="updates" label="Updates" />
        </J3SettingsPanel>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Dirty (unsaved)</small>
      <div class="docs-state-render">
        <Stage>
          <J3SettingsPanel class="panel" title="Notifications" :unsaved="2">
            <J3Switch v-model="updates" label="Updates" />
          </J3SettingsPanel>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
/* The stage hugs its content; the panel fills it like the one beside it. */
.panel {
  width: 100%;
}
</style>
