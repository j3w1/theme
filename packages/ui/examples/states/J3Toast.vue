<script setup lang="ts">
import { J3Toast } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Success</small>
      <div class="docs-state-render">
        <J3Toast state="ok" title="Saved" data-j3-component="J3Toast" data-j3-state="success" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy (3 px solid red)</small>
      <div class="docs-state-render">
        <J3Toast state="busy" title="Checking" :progress="68" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Danger</small>
      <div class="docs-state-render">
        <J3Toast state="error" title="Save failed" />
      </div>
    </div>
  </StateGrid>
</template>
