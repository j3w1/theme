<script lang="ts">
import type { J3DocumentGalleryItem } from "@j3w1/ui";
import photo from "./assets/carton-photo.svg";
import pdf from "./assets/document-pdf.svg";
import receipt from "./assets/document-receipt.svg";
import sheet from "./assets/document-sheet.svg";
import text from "./assets/document-text.svg";

export const documents: readonly J3DocumentGalleryItem[] = [
  { id: "doc-w12", type: "PDF", kind: "wire", title: "W12 · SWIFT transfer acknowledgment", parties: "Alderstone Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 4812", amount: 18400, currency: "USD", status: "ok", statusLabel: "Matched · R12", thumb: pdf, redacted: true, version: "v1", pages: 3 },
  { id: "doc-r12", type: "PNG", kind: "receipt", title: "R12 · Incoming bank credit slip", parties: "Coralbay Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 9034", amount: 18400, currency: "USD", status: "ok", statusLabel: "Linked to W12", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-w15", type: "PDF", kind: "wire", title: "W15 · Customs prepayment debit advice", parties: "Alderstone Sample Bank · Larkspur Port Clearing", date: "Dec 14", account: "•••• 4812", amount: 9200, currency: "USD", status: "waiting", statusLabel: "Awaiting receipt", thumb: pdf, redacted: true, version: "v1", pages: 2 },
  { id: "doc-st2", type: "JPG", kind: "statement", title: "Bramblequay settlement statement (rev 2)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 13", account: "•••• 4812", amount: 64200, currency: "USD", status: "ok", statusLabel: "Consistent · 4 wires", thumb: receipt, redacted: true, version: "v2" },
  { id: "doc-st1", type: "PNG", kind: "statement", title: "Bramblequay settlement statement (rev 1)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 11", account: "•••• 4812", amount: 63800, currency: "USD", status: "idle", statusLabel: "Superseded by rev 2", supersededBy: "rev 2 (doc-st2)", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-xl1", type: "XLSX", kind: "sheet", title: "December container goods workbook", parties: "Tallowbox Packaging Co · Case HL-2026-14", date: "Dec 13", account: "•••• 7710", amount: 226350, currency: "CNY", status: "ok", statusLabel: "Goods base confirmed", thumb: sheet, redacted: true, version: "v1" },
  { id: "doc-tx1", type: "TEXT", kind: "note", title: "Supplier payment instruction · Tallowbox", parties: "Tallowbox Packaging Co · R. Chen", date: "Dec 12", account: "•••• 7710", amount: 4320.5, currency: "USD", status: "warning", statusLabel: "Partial · $25 fee", thumb: text, redacted: true, version: "v1" },
  { id: "doc-im1", type: "JPG", kind: "photo", title: "Carton lot HL-14 warehouse intake photo", parties: "North Pier Logistics · Bay 4", date: "Dec 14", account: "•••• 4812", amount: 0, currency: "USD", status: "ok", statusLabel: "42 cartons verified", thumb: photo, redacted: false, version: "v1" },
];
</script>

<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentGallery, type J3DocumentCardView } from "@j3w1/ui";

const selected = ref<string[]>(["doc-w12"]);
const view = ref<J3DocumentCardView>("grid");
</script>

<template>
  <J3DocumentGallery
    v-model:selected="selected"
    v-model:view="view"
    :items="documents"
    :height="340"
  />
</template>
