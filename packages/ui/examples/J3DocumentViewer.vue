<script setup lang="ts">
import { J3DocumentViewer, type J3DocumentViewerPage } from "@j3w1/ui";

const pages: readonly J3DocumentViewerPage[] = [
  {
    page: 1,
    label: "Settlement cover",
    header: "BRAMBLEQUAY FREIGHT LTD · SETTLEMENT PACK",
    ref: "CASE HL-2026-14 · REV 2",
    blocks: [
      {
        title: "Parties & accounts",
        lines: [
          "Sender: North Pier Trading LLC · Acct •••• 4812",
          "Beneficiary: Bramblequay Freight Ltd · Acct •••• 9034",
        ],
      },
    ],
    footer: "Page 1 of 2 · Invented sample document",
  },
  {
    page: 2,
    label: "Container manifest",
    header: "NORTH PIER LOGISTICS · PACKING ANNEX",
    ref: "MANIFEST HL-14 · 42 CARTONS",
    blocks: [{ title: "Carton lots", lines: ["Lot A (Cartons 01–24): Ceramic display ware"] }],
    footer: "Page 2 of 2 · Invented sample document",
  },
];
const earlier: readonly J3DocumentViewerPage[] = [
  { ...pages[0], ref: "CASE HL-2026-14 · REV 1" },
];
</script>

<template>
  <J3DocumentViewer
    doc-id="settlement-pack"
    title="W12 · Commercial settlement pack.pdf"
    :pages="pages"
    :compare-pages="earlier"
  />
</template>
