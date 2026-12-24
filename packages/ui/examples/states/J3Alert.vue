<script setup lang="ts">
import { J3Alert } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Info</small>
      <div class="docs-state-render">
        <J3Alert state="info" title="Info notice" data-j3-component="J3Alert" data-j3-state="info" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Success</small>
      <div class="docs-state-render">
        <J3Alert state="ok" title="Saved" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Warning</small>
      <div class="docs-state-render">
        <J3Alert state="warning" title="Check budget" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Danger (warning triangle)</small>
      <div class="docs-state-render">
        <J3Alert state="error" title="Build failed" />
      </div>
    </div>
  </StateGrid>
</template>
