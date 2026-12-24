<script setup lang="ts">
import type { GalleryPageSection } from "../types";
import GallerySection from "./GallerySection.vue";

/* One settlement case across documents, reconciliation, balances and FX. The data is invented. */
defineProps<{ sections: GalleryPageSection[] }>();

const PARTS: Record<string, readonly string[]> = {
  "case-hl-2026-14": ["J3BalanceHero", "J3QuickActions", "J3FxRate", "J3Budget"],
  documents: ["J3DocumentGallery", "J3DocumentViewer"],
  reconciliation: ["J3Reconcile"],
  "ledger-and-cost-split": ["J3Ledger", "J3AllocationSplit"],
};
</script>

<template>
  <GallerySection
    v-for="section in sections"
    :id="section.id"
    :key="section.id"
    :title="section.title"
    :parts="PARTS[section.id]"
    :note="section.paragraphs[0]"
  />
</template>
