<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentGallery, type J3DocumentGalleryItem } from "@j3w1/ui";
import { documents } from "../parts/document-samples";
import ExampleGroup from "../parts/ExampleGroup.vue";

const types = ["PDF", "PNG", "JPG", "XLSX", "TEXT"];
const titles: Record<string, string> = { PDF: "Settlement pack", XLSX: "Goods sheet", TEXT: "Payment note" };
const parties = ["Bramblequay Freight Ltd", "Larkspur Port Clearing", "Tallowbox Packaging Co", "North Pier Logistics", "Alderstone Treasury"];
const statuses = [["ok", "Matched"], ["waiting", "Awaiting receipt"], ["warning", "Partial · fee"], ["idle", "Superseded"]] as const;
const many: J3DocumentGalleryItem[] = Array.from({ length: 500 }, (_, index) => {
  const sample = documents[index];
  if (sample) return sample;
  const type = types[index % 5]!;
  const [status, statusLabel] = statuses[index % 4]!;
  const number = (value: number) => `DOC-${String(value).padStart(3, "0")}`;
  return {
    id: `doc-v-${index + 1}`,
    type,
    kind: type === "XLSX" ? "sheet" : type === "TEXT" ? "note" : "wire",
    title: `${number(index + 1)} · ${titles[type] ?? "Bank slip"} HL-${(index % 24) + 1}`,
    parties: `${parties[index % 5]} · M. Soto`,
    date: `Dec ${14 - (index % 12)}`,
    account: `•••• ${4100 + ((index * 17) % 5800)}`,
    amount: 850 + ((index * 373) % 24000),
    currency: index % 4 === 0 ? "CNY" : "USD",
    status,
    statusLabel,
    supersededBy: status === "idle" ? number(index + 2) : undefined,
    thumb: documents.find((document) => document.type === type)?.thumb,
    redacted: type !== "JPG",
  };
});
const selected = ref<string[]>(["doc-w12"]);
</script>

<template>
  <ExampleGroup caption="500 virtualized cards · grid &amp; list views, type/status filters &amp; multi-select">
    <J3DocumentGallery v-model:selected="selected" :items="many" :height="360" />
  </ExampleGroup>
</template>
