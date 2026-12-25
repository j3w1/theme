<script setup lang="ts">
import { J3Watchlist } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { watchlistItems, watchlistSummary } from "../parts/finance-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Watchlist tab</small>
      <div class="docs-state-render">
        <J3Watchlist :summary="watchlistSummary" :items="watchlistItems" as-of="14:02" source="Delayed 10 min" data-j3-component="J3Watchlist" data-j3-state="watchlist" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Stale feed</small>
      <div class="docs-state-render">
        <J3Watchlist :summary="watchlistSummary" :items="watchlistItems" as-of="13:05" stale />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3Watchlist loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Watchlist error="Market quotes failed to load." />
      </div>
    </div>
  </StateGrid>
</template>
