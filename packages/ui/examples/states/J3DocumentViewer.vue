<script setup lang="ts">
import { J3DocumentViewer } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { earlierSettlementPages, settlementPages } from "../parts/document-samples";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Ready · multi-page PDF</small>
      <div class="docs-state-render">
        <J3DocumentViewer
          doc-id="doc-w12-states"
          title="W12 · Commercial settlement pack.pdf"
          :pages="settlementPages"
          :compare-pages="earlierSettlementPages"
          data-j3-component="J3DocumentViewer"
          data-j3-state="ready"
        />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3DocumentViewer loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3DocumentViewer error="PDF file stream interrupted." />
      </div>
    </div>
  </StateGrid>
</template>
