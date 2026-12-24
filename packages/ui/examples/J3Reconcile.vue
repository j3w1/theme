<script lang="ts">
import type { J3ReconcileRecord } from "@j3w1/ui";

export const wire: J3ReconcileRecord = {
  kind: "Wire W12",
  ref: "MT103-8821",
  title: "Bramblequay deposit wire",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

export const receipt: J3ReconcileRecord = {
  kind: "Receipt R12",
  ref: "RCPT-4409",
  title: "Bramblequay incoming credit",
  party: "Coralbay Sample Bank · •••• 9034",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};
</script>

<script setup lang="ts">
import { J3Reconcile } from "@j3w1/ui";
</script>

<template>
  <J3Reconcile
    :left="wire"
    :right="receipt"
    state="matched"
    note="Exact amount and reference verified across both statements."
  />
</template>
