<script setup lang="ts">
import { J3Terminal } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Running (3 px bar)</small>
      <div class="docs-state-render">
        <J3Terminal :lines="[{ text: 'Running checks…' }]" running="Running checks" data-j3-component="J3Terminal" data-j3-state="running" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Exit 0</small>
      <div class="docs-state-render">
        <J3Terminal :lines="[{ parts: [['✓ exit 0 · 1.2 s', 'ok']] }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Exit 1</small>
      <div class="docs-state-render">
        <J3Terminal :lines="[{ parts: [['× exit 1 · failed', 'error']] }]" />
      </div>
    </div>
  </StateGrid>
</template>
