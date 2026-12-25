<script setup lang="ts">
import { J3SearchField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3SearchField label="Search tokens" placeholder="Find a token" model-value="" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>With query</small>
      <div class="docs-state-render">
        <J3SearchField label="Search tokens" placeholder="Find a token" model-value="red" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3SearchField label="Search tokens" placeholder="Find a token" model-value="red" loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3SearchField label="Search tokens" placeholder="Find a token" model-value="red" disabled />
      </div>
    </div>
  </StateGrid>
</template>
