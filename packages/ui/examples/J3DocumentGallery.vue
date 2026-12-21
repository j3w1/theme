<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentGallery, type J3DocumentCardView, type J3DocumentGalleryItem } from "@j3w1/ui";

const selected = ref<string[]>(["doc-w12"]);
const view = ref<J3DocumentCardView>("grid");
const items: readonly J3DocumentGalleryItem[] = [
  {
    id: "doc-w12",
    type: "PDF",
    title: "W12 · SWIFT transfer acknowledgment",
    parties: "Alderstone Sample Bank · Bramblequay Freight Ltd",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 18400,
    currency: "USD",
    status: "ok",
    statusLabel: "Matched · R12",
    redacted: true,
  },
  {
    id: "doc-w15",
    type: "PDF",
    title: "W15 · Customs prepayment debit advice",
    parties: "Alderstone Sample Bank · Larkspur Port Clearing",
    date: "Dec 14",
    account: "•••• 4812",
    amount: 9200,
    currency: "USD",
    status: "waiting",
    statusLabel: "Awaiting receipt",
    redacted: true,
  },
];
</script>

<template>
  <J3DocumentGallery
    v-model:selected="selected"
    v-model:view="view"
    :items="items"
    :height="320"
  />
</template>
