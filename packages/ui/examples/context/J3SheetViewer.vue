<script setup lang="ts">
import { J3SheetViewer } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { goodsWorkbook } from "../parts/document-samples";
</script>

<template>
  <ExampleGroup caption="Sticky headers, frozen first column, sheet tabs &amp; cell copy">
    <J3SheetViewer title="December container goods workbook.xlsx" :sheets="goodsWorkbook" />
  </ExampleGroup>
</template>
