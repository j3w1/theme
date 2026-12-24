<script setup lang="ts">
import { J3Tabs } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Active &amp; idle</small>
      <div class="docs-state-render">
        <J3Tabs label="Views" :items="['Overview', 'Review']" model-value="Overview" data-j3-component="J3Tabs" data-j3-state="active-idle" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled tab (38%)</small>
      <div class="docs-state-render">
        <J3Tabs label="Views" :items="['Overview', { label: 'Review', disabled: true }]" model-value="Overview" />
      </div>
    </div>
  </StateGrid>
</template>
