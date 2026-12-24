<script setup lang="ts">
import { J3RouteProgress, J3Text } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>In progress (2 px solid #f73f35)</small>
      <div class="docs-state-render">
        <J3RouteProgress inline label="Publishing" :progress="68" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Indeterminate (30% red)</small>
      <div class="docs-state-render">
        <J3RouteProgress inline label="Publishing" loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Idle (hidden)</small>
      <div class="docs-state-render">
        <J3Text kind="small" text="No route change in progress." />
      </div>
    </div>
  </StateGrid>
</template>
