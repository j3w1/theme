<script setup lang="ts">
import { J3TextViewer } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const text = [
  "SUPPLIER PAYMENT INSTRUCTION · CASE HL-2026-14",
  "Date: Dec 12, 2026 · 16:40 local time",
  "Supplier: Tallowbox Packaging Co (contact: R. Chen)",
  "Invoice: INV-SP-441 · Carton printing & export box balance",
  "------------------------------------------------------------",
  "Beneficiary Bank: East Bay Bank · Branch 042",
  "Account (masked): •••• 7710",
  "Amount due: $4,320.50 USD",
  "Expected intermediary lifting fee: $25.00 USD",
  "------------------------------------------------------------",
  "Verification log:",
  '1. Verified invoice line count against workbook sheet "Container Goods".',
  "2. Wire W14 initiated Dec 13 via Alderstone Sample Bank (MT103-8910).",
  "3. Receipt R14 credited $4,295.50 USD — flagged Partial ($25.00 fee).",
].join("\n");
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Wrapped with line numbers</small>
      <div class="docs-state-render">
        <J3TextViewer title="tallowbox-payment-instruction.txt" :text="text" data-j3-component="J3TextViewer" data-j3-state="wrapped" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3TextViewer loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3TextViewer title="empty.txt" text="" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3TextViewer error="Unable to load text file." />
      </div>
    </div>
  </StateGrid>
</template>
