<script setup lang="ts">
import { ref } from "vue";
import {
  J3Button, J3Card, J3Chart, J3Cluster, J3Code, J3Icon, J3IconButton, J3ListRow, J3Money, J3StackBar, J3Status, J3Table,
  type J3MoneyKind, type J3TableColumn,
} from "@j3w1/ui";
import MovementIcon from "../parts/MovementIcon";

const masked = ref(false);
const change = { pct: 2.4, amount: 1240, currency: "CNY" };
const trend = [1148200, 1162400, 1159800, 1184500, 1205100, 1219800, 1234567.89];

const ledgerColumns: J3TableColumn[] = [
  { key: "entry", label: "Entry" },
  { key: "amount", label: "Amount (USD)", numeric: true },
];
const ledger = [
  { id: 1, entry: "Release credit", amount: 450 },
  { id: 2, entry: "Runner compute", amount: -82.4 },
  { id: 3, entry: "Net balance", amount: 367.6, kind: "total" },
];

const statementColumns: J3TableColumn[] = [
  { key: "title", label: "Entry" },
  { key: "amount", label: "Amount (USD)", numeric: true, money: true },
];
const statement = [
  { id: 1, title: "Loan", amount: 1800, kind: "loan" },
  { id: 2, title: "Fee", amount: 20, kind: "fee", direction: "out" },
  { id: 3, title: "Refund", amount: 80, kind: "refund", direction: "in" },
  { id: 4, title: "Unavailable", amount: 420, disabled: true },
];

interface Movement {
  icon: string;
  tone: "in" | "out" | "neutral";
  kind: J3MoneyKind;
  title: string;
  meta: string;
  currency: string;
  amount: number;
  state: string;
  verified: boolean;
}

const movements: Movement[] = [
  { icon: "incoming", tone: "in", kind: "in", title: "Payment in · North Pier Logistics", meta: "Nov 9 · proven by DOC-102", currency: "CNY", amount: 12400, state: "Unmatched", verified: false },
  { icon: "transfer", tone: "in", kind: "in", title: "Transfer settled · allocation confirmed", meta: "Oct 24 · proven by DOC-122", currency: "CNY", amount: 87450, state: "Settled", verified: true },
  { icon: "bill", tone: "neutral", kind: "bill", title: "Freight bill, revised", meta: "Nov 14 · proven by DOC-104", currency: "USD", amount: 3720, state: "Verified", verified: true },
  { icon: "credit", tone: "neutral", kind: "credit", title: "Freight credit", meta: "Nov 14 · proven by DOC-104", currency: "USD", amount: -150, state: "Verified", verified: true },
  { icon: "charge", tone: "out", kind: "charge", title: "Bank charge", meta: "Nov 9 · proven by DOC-103", currency: "CNY", amount: 35, state: "Verified", verified: true },
  { icon: "refund", tone: "neutral", kind: "refund", title: "Sample refund", meta: "Nov 6", currency: "CNY", amount: 800.4, state: "Unknown", verified: false },
];
const allocationOpen = ref(true);
const toggleAllocation = () => {
  allocationOpen.value = !allocationOpen.value;
};

const flows = [
  { label: "In", money: "in", value: 96400 },
  { label: "Out", money: "out", value: 58120 },
];
const months = [
  { label: "September", bars: [74500, 62500] },
  { label: "October", bars: [96400, 58120] },
];
const source = movements
  .map(({ amount, currency, kind }) => `<J3Money :amount="${amount}" currency="${currency}" kind="${kind}" />`)
  .join("\n");
</script>

<template>
  <div class="sizes">
    <div class="size">
      <small>hero · 32 px</small>
      <J3Money size="hero" currency="CNY" kind="balance" :amount="1234567.89" :masked="masked" code :change="change" :sparkline="trend" />
    </div>
    <div class="size">
      <small>card · 20 px</small>
      <J3Money size="card" currency="USD" kind="in" :amount="48920.5" :masked="masked" signed code />
    </div>
    <div class="size">
      <small>list · 14 px</small>
      <J3Money size="list" currency="USD" kind="out" :amount="-318.5" :masked="masked" signed code />
    </div>
    <div class="size">
      <small>row · 12 px</small>
      <J3Money size="row" currency="USD" kind="neutral" :amount="0" :masked="masked" signed />
    </div>
  </div>
  <J3Cluster>
    <J3Button :icon="masked ? 'eye' : 'eye-off'" @click="masked = !masked">{{ masked ? "Show amounts" : "Mask amounts" }}</J3Button>
  </J3Cluster>
  <J3Table label="Ledger" :columns="ledgerColumns" :rows="ledger">
    <template #cell="{ column, row, value }">
      <J3Money v-if="typeof column === 'object' && column.key === 'amount'" size="row" :amount="Number(value)" :kind="row.kind as J3MoneyKind | undefined" :masked="masked" />
      <template v-else>{{ value }}</template>
    </template>
  </J3Table>
  <section class="movements" aria-label="Movements">
    <h4>Movements · newest first</h4>
    <article v-for="item in movements" :key="item.icon">
      <J3ListRow
        :title="item.title"
        :meta="item.meta"
        :interactive="item.icon === 'transfer'"
        :aria-expanded="item.icon === 'transfer' ? allocationOpen : undefined"
        :aria-controls="item.icon === 'transfer' ? 'movement-allocation' : undefined"
        v-on="item.icon === 'transfer' ? { activate: toggleAllocation } : {}"
      >
        <template #leading><MovementIcon :kind="item.icon" :tone="item.tone" /></template>
        <template #trailing>
          <div class="total">
            <J3Money size="list" :amount="item.amount" :currency="item.currency" :kind="item.kind" :masked="masked" code />
            <J3Status size="sm" variant="boxed" :state="item.verified ? 'ok' : 'review'" :label="item.state" />
          </div>
        </template>
      </J3ListRow>
      <div v-if="item.icon === 'transfer'" v-show="allocationOpen" id="movement-allocation" class="allocation">
        <div><J3Icon name="check" /> Allocation confirmed · two components</div>
        <div>Previously accounted funds <J3Money size="row" currency="CNY" :amount="42450" kind="in" :masked="masked" code /></div>
        <div>Provided by M. Soto <J3Money size="row" currency="CNY" :amount="45000" kind="in" :masked="masked" code /></div>
      </div>
    </article>
  </section>
  <h4>Balances and movement kinds</h4>
  <J3Card title="Operating treasury · CNY">
    <template #actions>
      <J3IconButton :icon="masked ? 'eye' : 'eye-off'" :label="masked ? 'Show amounts' : 'Hide amounts'" @click="masked = !masked" />
    </template>
    <J3Money size="hero" currency="CNY" kind="balance" :amount="1234567.89" :masked="masked" :change="change" :sparkline="trend" />
  </J3Card>
  <J3Table label="Statement" :columns="statementColumns" :rows="statement" />
  <J3Cluster>
    <J3Money size="list" :amount="128" kind="neutral" code tint :masked="masked" />
    <J3Money size="list" :amount="128" disabled />
  </J3Cluster>
  <h4>Movement totals · CNY</h4>
  <J3StackBar label="October" :items="flows" />
  <J3Chart label="Incoming and outgoing amounts" type="grouped" :series="flows" :items="months" :height="136" axis />
  <J3Code lang="vue" label="vue · movement" :text="source" />
</template>

<style scoped>
.sizes {
  display: grid;
  gap: var(--v5-size-space-12);
  min-width: 0;
}

.size {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: var(--v5-size-space-16);
  align-items: baseline;
  justify-content: space-between;
  padding: var(--v5-size-space-6) 0;
  border-bottom: 1px solid var(--color-v5-hairline);
}

.size:last-child {
  border-bottom: 0;
}

.size > small {
  min-width: 12ch;
  font-size: var(--v5-type-font-caption);
  line-height: 16px;
  color: var(--color-v5-subtle);
}

/* v1.38's page, not its component, lays these six rows out: 50 px each, the amount on the title's line and the status on
   the line below (built html:5881-5908; A371). */
.movements {
  min-width: 0;
  background: var(--color-v5-canvas);
}

.movements > h4 {
  margin: 0;
  padding: 0 var(--v5-size-space-2) var(--v5-size-space-6);
}

.movements > article {
  padding: var(--v5-size-space-6) var(--v5-size-space-2);
}

.movements :deep(.j3-list-row) {
  flex-wrap: nowrap;
  gap: 0 var(--v5-size-space-12);
  padding: 0;
  border: 0;
}

.movements :deep(.j3-row-content > strong) {
  font-size: var(--v5-type-font-panel);
  font-weight: 700;
  line-height: 1.25rem;
  color: var(--color-v5-heading);
}

.movements :deep(.j3-row-content > small) {
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: var(--color-v5-subtle);
}

.total {
  display: grid;
  grid-template-rows: minmax(1.25rem, auto) minmax(1.125rem, auto);
  align-items: center;
  justify-items: end;
}

.total :deep(.j3-status) {
  align-self: start;
}

.allocation {
  margin: var(--v5-size-space-4) 0 0 42px;
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: var(--color-v5-subtle);
}

.allocation > div {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-4);
  align-items: center;
}
</style>
