<script setup lang="ts">
import { ref } from "vue";
import { J3Composer } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const empty = ref("");
const draft = ref("Las cajas salen hoy.");
</script>

<template>
  <StateGrid subtle :min="330">
    <div class="docs-state-unit">
      <small>Empty · mic</small>
      <div class="docs-state-render">
        <J3Composer v-model="empty" data-j3-component="J3Composer" data-j3-state="empty-mic" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Typing · send</small>
      <div class="docs-state-render">
        <J3Composer v-model="draft" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Sending</small>
      <div class="docs-state-render">
        <J3Composer model-value="Las cajas salen hoy." loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Composer model-value="" disabled />
      </div>
    </div>
  </StateGrid>
</template>
