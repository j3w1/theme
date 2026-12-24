<script setup lang="ts">
import { J3Money } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Inflow (mint + sign)</small>
      <div class="docs-state-render">
        <J3Money :amount="1240" signed data-j3-component="J3Money" data-j3-state="inflow" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Outflow (danger + sign)</small>
      <div class="docs-state-render">
        <J3Money :amount="-318.5" signed />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Zero / neutral</small>
      <div class="docs-state-render">
        <J3Money :amount="0" signed />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Money :amount="120" signed disabled />
      </div>
    </div>
  </StateGrid>
</template>
