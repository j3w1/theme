<script setup lang="ts">
import { J3DocumentViewer } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { earlierSettlementPages, settlementPages } from "../parts/document-samples";
</script>

<template>
  <ExampleGroup caption="Offline vector PDF · search with J3Match, version compare with synced scroll, rotate, zoom &amp; ? shortcuts">
    <J3DocumentViewer doc-id="doc-w12-examples" title="W12 · Commercial settlement pack.pdf" :pages="settlementPages" :compare-pages="earlierSettlementPages" />
  </ExampleGroup>
</template>
