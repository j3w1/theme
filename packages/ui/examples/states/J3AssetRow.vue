<script setup lang="ts">
import { J3AssetRow } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { assets } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle :min="316">
    <div class="docs-state-unit">
      <small>Positive · interactive</small>
      <div class="docs-state-render">
        <J3AssetRow v-bind="assets[0]" data-j3-component="J3AssetRow" data-j3-state="positive" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Negative · selected</small>
      <div class="docs-state-render">
        <J3AssetRow v-bind="assets[2]" selected />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Initials fallback</small>
      <div class="docs-state-render">
        <J3AssetRow code="TR" name="Treasury Sweep" subtitle="Alderstone Ops" initials="TS" :amount="18400" currency="USD" :change-pct="0.45" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3AssetRow loading />
      </div>
    </div>
  </StateGrid>
</template>
