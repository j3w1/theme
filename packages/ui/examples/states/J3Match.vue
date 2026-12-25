<script setup lang="ts">
import { J3Match } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Two words</small>
      <div class="docs-state-render"><J3Match text="Café delivery · Lima" query="cafe lim" /></div>
    </div>
    <div class="docs-state-unit">
      <small>No match</small>
      <div class="docs-state-render"><J3Match text="Café delivery · Lima" query="Cusco" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Empty query</small>
      <div class="docs-state-render"><J3Match text="Café delivery · Lima" query="" /></div>
    </div>
  </StateGrid>
</template>
