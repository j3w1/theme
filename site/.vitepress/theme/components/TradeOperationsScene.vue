<script setup lang="ts">
import { ref } from "vue";
import {
  J3AllocationSplit, J3BalanceHero, J3Budget, J3DocumentGallery, J3DocumentViewer, J3FxRate, J3Ledger, J3QuickActions, J3Reconcile, J3Stack,
  type J3DocumentCardView, type J3DocumentGalleryItem, type J3ReconcileRecord, type J3ReconcileState,
} from "@j3w1/ui";
import { costs } from "../../../../packages/ui/examples/J3AllocationSplit.vue";
import { documents } from "../../../../packages/ui/examples/J3DocumentGallery.vue";
import { earlierPages, pages } from "../../../../packages/ui/examples/J3DocumentViewer.vue";
import { movements } from "../../../../packages/ui/examples/J3Ledger.vue";
import { receipt, wire } from "../../../../packages/ui/examples/J3Reconcile.vue";
import type { GalleryPageSection } from "../types";
import GallerySection from "./GallerySection.vue";

/* One settlement case across documents, reconciliation, balances and FX. The data is invented. Opening a document
   shows it in the viewer and its wire and receipt under Reconciliation. */
defineProps<{ sections: GalleryPageSection[] }>();

const PARTS: Record<string, readonly string[]> = {
  "case-hl-2026-14": ["J3BalanceHero", "J3QuickActions", "J3FxRate", "J3Budget"],
  documents: ["J3DocumentGallery", "J3DocumentViewer"],
  reconciliation: ["J3Reconcile"],
  "ledger-and-cost-split": ["J3Ledger", "J3AllocationSplit"],
};

interface Match {
  left: J3ReconcileRecord;
  right: J3ReconcileRecord | null;
  state: J3ReconcileState;
  note: string;
}

const matched: Match = {
  left: wire,
  right: receipt,
  state: "matched",
  note: "Exact amount and reference verified across both statements.",
};
const matches: Record<string, Match> = {
  "doc-w15": {
    left: { kind: "Wire W15", ref: "MT103-8944", title: "Larkspur customs prepayment", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 14", amount: 9200, currency: "USD" },
    right: null,
    state: "awaiting",
    note: "SWIFT sent 13:45; awaiting beneficiary bank credit slip.",
  },
  "doc-tx1": {
    left: { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 13", amount: 4320.5, currency: "USD" },
    right: { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: "East Bay Bank · •••• 7710", date: "Dec 13", amount: 4295.5, currency: "USD" },
    state: "partial",
    note: "$25.00 intermediary lifting fee deducted before credit.",
  },
};
const selected = ref<string[]>(["doc-w12"]);
const view = ref<J3DocumentCardView>("grid");
const active = ref(documents[0]);
const match = ref(matched);

function openDocument(document: J3DocumentGalleryItem) {
  active.value = document;
  match.value = matches[document.id] ?? matched;
}
</script>

<template>
  <GallerySection
    v-for="section in sections"
    :id="section.id"
    :key="section.id"
    :title="section.title"
    :parts="PARTS[section.id]"
    :note="section.paragraphs[0]"
  >
    <div v-if="section.id === 'case-hl-2026-14'" class="case">
      <J3BalanceHero
        label="Treasury balance"
        :amount="126480.5"
        currency="USD"
        :approx-amount="916793.9"
        approx-currency="CNY"
        :change="{ pct: 2.4, amount: 2960 }"
        :sparkline="[118200, 119450, 117100, 121300, 124250, 126480.5]"
        as-of="14:02"
      >
        <template #actions><J3QuickActions sticky-mobile /></template>
      </J3BalanceHero>
      <J3Stack :gap="10">
        <J3FxRate
          base="USD"
          quote="CNY"
          :rate="7.2485"
          :bid="7.2473"
          :ask="7.2497"
          :change-pct="0.42"
          as-of="14:02"
          source="Interbank mid"
          :age-minutes="2"
          :sparkline="[7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485]"
        />
        <J3Budget label="Container HL-14 budget" :spent="18400" :limit="26000" currency="USD" variant="bar" :pace-pct="55" />
      </J3Stack>
    </div>
    <div v-else-if="section.id === 'documents'" class="documents">
      <J3DocumentGallery
        v-model:selected="selected"
        v-model:view="view"
        label="Settlement evidence"
        :items="documents"
        :height="320"
        @open="openDocument"
      />
      <J3DocumentViewer :doc-id="active.id" :title="active.title" :pages="pages" :compare-pages="earlierPages" />
    </div>
    <J3Reconcile v-else-if="section.id === 'reconciliation'" v-bind="match" />
    <div v-else class="split">
      <J3Ledger label="Movements" :items="movements" currency="USD" :height="300" />
      <J3AllocationSplit title="Cost split" currency="USD" :items="costs" />
    </div>
  </GallerySection>
</template>

<style scoped>
.case,
.documents,
.split {
  display: grid;
  gap: 12px;
}

.documents {
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}

.case {
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
}

.split {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 860px) {
  .case {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 780px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
