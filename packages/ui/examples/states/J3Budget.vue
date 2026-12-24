<script setup lang="ts">
import { J3Budget } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="316" style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>On track · bar + ring</small>
      <div class="docs-state-render">
        <J3Budget label="Monthly freight budget" :spent="18400" :limit="26000" currency="USD" period="Dec 2026 · day 14 of 31" :pace-pct="55" data-j3-component="J3Budget" data-j3-state="onTrack" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Near limit · bar</small>
      <div class="docs-state-render">
        <J3Budget label="Customs brokerage" :spent="8400" :limit="9500" currency="USD" period="Dec 2026 · day 14 of 31" variant="bar" :pace-pct="60" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Over budget · ring</small>
      <div class="docs-state-render">
        <J3Budget label="Urgent air courier" :spent="5400" :limit="4500" currency="USD" period="Dec 2026 · day 14 of 31" variant="ring" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3Budget loading />
      </div>
    </div>
  </StateGrid>
</template>
