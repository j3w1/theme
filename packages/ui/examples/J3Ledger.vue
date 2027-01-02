<script setup lang="ts">
import { J3Ledger, type J3LedgerEntry } from "@j3w1/ui";

const movements: readonly J3LedgerEntry[] = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", evidenceHref: "#main", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", evidenceHref: "#main", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "gap-1", kind: "gap", label: "Dec 11–13 · 3 days with no movements" },
  { id: "mv-4", day: "Dec 10", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", evidenceHref: "#main", showCode: false },
  { id: "mv-5", day: "Dec 10", title: "Customs brokerage hold", counterparty: "Pacific Basin Agency", time: "15:05", kind: "fee", amount: 640, currency: "USD", status: "declined", statusLabel: "Declined", initials: "PB", showCode: false },
  { id: "gap-2", kind: "gap", tone: "warn", label: "Nov 19 – Dec 9 · 21 days not observed" },
  { id: "mv-6", day: "Nov 18", title: "Distributor invoice settle", counterparty: "L. Morales · West Coast", time: "10:30", kind: "in", amount: 12950, currency: "USD", status: "settled", statusLabel: "Settled", initials: "LM", showCode: false },
];
</script>

<template>
  <J3Ledger :items="movements" currency="USD" grouped :height="320" />
</template>
