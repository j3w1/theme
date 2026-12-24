<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentCard } from "@j3w1/ui";
import thumb from "./assets/document-pdf.svg";

const selected = ref(false);
</script>

<template>
  <J3DocumentCard
    id="doc-w12"
    type="PDF"
    title="W12 · SWIFT transfer acknowledgment"
    parties="Alderstone Sample Bank · Bramblequay Freight Ltd"
    date="Dec 14"
    account="•••• 4812"
    :amount="18400"
    currency="USD"
    status="ok"
    status-label="Matched · R12"
    :thumb="thumb"
    redacted
    :selected="selected"
    @select="selected = !selected"
  />
</template>
