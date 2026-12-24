<script setup lang="ts">
import { J3SheetViewer } from "@j3w1/ui";
import { goodsWorkbook } from "../parts/document-samples";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Multi-sheet workbook</small>
      <div class="docs-state-render">
        <J3SheetViewer title="December container goods workbook.xlsx" :sheets="goodsWorkbook" data-j3-component="J3SheetViewer" data-j3-state="multi-sheet-workbook" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3SheetViewer loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3SheetViewer error="Spreadsheet preview failed." />
      </div>
    </div>
  </StateGrid>
</template>
