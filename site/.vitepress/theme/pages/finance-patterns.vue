<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { withBase } from "vitepress";
import {
  J3AllocationSplit, J3BalanceHero, J3Budget, J3CashFlow, J3FxConverter, J3Gauge, J3Ledger, J3PnLCalendar, J3PriceChart,
  J3QuickActions, J3Reconcile, J3StatList, J3Watchlist,
  type J3AllocationSplitItem, type J3ChoiceValue, type J3LedgerItem, type J3ReconcileRecord, type J3StatListItem, type J3WatchlistItem,
  type J3WatchlistTab,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* One treasury desk seen four ways. The eye on the balance hides the amounts of the whole page. */
defineProps<{ model: DocPageModel }>();

/* On a phone the quick actions stand last in the section, so they stay at the bottom of the screen while it scrolls.
   Inside the balance they could only stick within its footer. A focused action keeps the focus when they move. */
const phone = ref(false);
const balance = ref<HTMLElement>();
let narrow: MediaQueryList | undefined;
const actionButtons = () => [...balance.value?.querySelectorAll<HTMLElement>('[data-j3-cmp="J3QuickActions"] button') ?? []];

/* While the row stands at the bottom, the scrolling page keeps that much room free, so a focused control never ends
   behind it (A508). Not while the row itself has the focus: the page would then scroll at every step within it. */
let row: HTMLElement | undefined;
let scroller: HTMLElement | undefined;
let rowSize: ResizeObserver | undefined;
const keepClear = (focus: EventTarget | null = document.activeElement) => {
  if (!scroller) return;
  const clear = row && !(focus instanceof Node && row.contains(focus));
  scroller.style.scrollPaddingBottom = clear ? `${row!.offsetHeight + 4}px` : "";
};
const watchRow = () => {
  rowSize?.disconnect();
  scroller ??= balance.value?.closest<HTMLElement>(".j3-scroll-area-viewport") ?? undefined;
  row = balance.value?.querySelector<HTMLElement>(':scope > [data-j3-cmp="J3QuickActions"]') ?? undefined;
  keepClear();
  if (!row) return;
  rowSize = new ResizeObserver(() => keepClear());
  rowSize.observe(row, { box: "border-box" });
};
const syncPhone = async () => {
  const focused = actionButtons().findIndex((button) => button === document.activeElement);
  phone.value = narrow?.matches ?? false;
  await nextTick();
  watchRow();
  if (focused >= 0) actionButtons()[focused]?.focus({ preventScroll: true });
};
onMounted(() => {
  narrow = matchMedia("(max-width: 480px)");
  void syncPhone();
  narrow.addEventListener("change", syncPhone);
});
onUnmounted(() => {
  narrow?.removeEventListener("change", syncPhone);
  rowSize?.disconnect();
  row = undefined;
  keepClear();
});

const amount = ref(10000);
const from = ref("USD");
const to = ref("CNY");
const rates: Record<string, number> = { "USD/CNY": 7.2485, "CNY/USD": 0.13796, "USD/PEN": 3.742, "PEN/USD": 0.26724, "EUR/USD": 1.0842, "USD/EUR": 0.9223, "CNY/PEN": 0.5162, "PEN/CNY": 1.9371 };
const liquidity: J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

const range = ref<J3ChoiceValue>("1M");
const netValue = [
  { label: "Nov 15", value: 118200 }, { label: "Nov 19", value: 119450 }, { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 }, { label: "Dec 01", value: 118900 }, { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 }, { label: "Dec 10", value: 123100 }, { label: "Dec 12", value: 124250 }, { label: "Dec 14", value: 126480 },
];
const tab = ref<J3WatchlistTab>("Watchlist");
const quotes = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];
const accounts: J3WatchlistItem[] = [
  { code: "USD", name: "US Dollar Reserve", subtitle: "Alderstone Operating · USD", amount: 84240.5, currency: "USD", changePct: 1.84, sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5], watched: true },
  { code: "CNY", name: "Renminbi Settlement", subtitle: "Supplier Clearing · CNY", amount: 305840, currency: "CNY", changePct: 0.62, sparkline: [301000, 302400, 303100, 302900, 304600, 305840], watched: true },
  { code: "PEN", name: "Sol Working Account", subtitle: "Retail Treasury · PEN", amount: 41280, currency: "PEN", changePct: -0.45, sparkline: [41900, 41820, 41650, 41700, 41420, 41280], watched: true },
  { code: "EUR", name: "Euro Escrows", subtitle: "Freight Buffer · EUR", amount: 14600, currency: "EUR", changePct: -0.92, sparkline: [14920, 14850, 14790, 14720, 14680, 14600], watched: false },
  { code: "GBP", name: "Sterling Hold", subtitle: "Sample Accounts · GBP", amount: 8940, currency: "GBP", changePct: 0.28, sparkline: [8890, 8900, 8915, 8910, 8925, 8940], watched: false },
];

const evidenceHref = withBase("/gallery-documents/#sample-j3documentviewer");
const movements: J3LedgerItem[] = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", evidenceHref, showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", evidenceHref, showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "mv-4", day: "Yesterday · Dec 13", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", evidenceHref, showCode: false },
  { id: "mv-5", day: "Yesterday · Dec 13", title: "Customs brokerage hold", counterparty: "Pacific Basin Agency", time: "15:05", kind: "fee", amount: 640, currency: "USD", status: "declined", statusLabel: "Declined", initials: "PB", showCode: false },
  { id: "mv-6", day: "Yesterday · Dec 13", title: "Distributor invoice settle", counterparty: "L. Morales · West Coast", time: "10:30", kind: "in", amount: 12950, currency: "USD", status: "settled", statusLabel: "Settled", initials: "LM", showCode: false },
];
const wire: J3ReconcileRecord = { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: "Alderstone Sample Bank · •••• 4812", date: "Dec 13", amount: 4320.5, currency: "USD" };
const receipt: J3ReconcileRecord = { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: "East Bay Bank · •••• 7710", date: "Dec 13", amount: 4295.5, currency: "USD" };

const split: J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];
const periods = [
  { label: "Jul", in: 42100, out: 31400 }, { label: "Aug", in: 48900, out: 35200 }, { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 }, { label: "Nov", in: 61800, out: 44100 }, { label: "Dec", in: 53400, out: 32700 },
];
const days = [
  1420, -380, 920, 2150, 0, 0, 640, -1120, 1890, 740, 1310, -260, 0, 2480,
  510, -690, 1190, 830, 0, 0, 1640, -410, 980, 1520, 0, 420, -890, 2110,
].map((value, index) => ({ day: index + 1, amount: value }));
</script>

<template>
  <DocPageTemplate :model="model" related="links" class="docs-finance">
    <template #section-balance-and-privacy>
      <div ref="balance" class="docs-balance" @focusin="keepClear($event.target)" @focusout="keepClear($event.relatedTarget)">
        <div class="docs-panels">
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
            <template v-if="!phone" #actions><J3QuickActions sticky-mobile /></template>
          </J3BalanceHero>
          <div class="docs-pair">
            <J3StatList title="Account liquidity" :items="liquidity" />
            <J3FxConverter v-model:amount="amount" v-model:from="from" v-model:to="to" :rates="rates" :fee-pct="0.25" as-of="14:02" source="Desk quote" :age-minutes="3" />
          </div>
        </div>
        <J3QuickActions v-if="phone" sticky-mobile />
      </div>
    </template>

    <template #section-markets-and-curves>
      <div class="docs-panels">
        <J3PriceChart v-model:range="range" title="Treasury net value" currency="USD" :points="netValue" :baseline="119000" as-of="14:02" source="Desk mark" />
        <J3Watchlist v-model:tab="tab" :summary="quotes" :items="accounts" as-of="14:02" source="Delayed 10 min" />
      </div>
    </template>

    <template #section-ledger-and-reconciliation>
      <div class="docs-panels">
        <J3Ledger :items="movements" currency="USD" :height="340" />
        <J3Reconcile :left="wire" :right="receipt" state="partial" note="$25.00 intermediary lifting fee deducted before credit." />
      </div>
    </template>

    <template #section-planning-and-scores>
      <div class="docs-panels">
        <div class="docs-pair">
          <J3Budget label="Monthly freight budget" period="Dec 2026 · day 14 of 31" :spent="18400" :limit="26000" currency="USD" :pace-pct="55" />
          <J3AllocationSplit title="December settlement split" currency="USD" :items="split" />
        </div>
        <div class="docs-pair">
          <J3CashFlow title="6-month cash flow" currency="USD" :periods="periods" />
          <J3PnLCalendar month="Dec 2026" :start-offset="2" currency="USD" :days="days" />
        </div>
        <J3Gauge label="Treasury readiness score" :value="78" :max="100" unit="%" :marker="70" marker-label="Target" />
      </div>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
@media (max-width: 760px) {
  .docs-finance > :deep(.docs-next-links) {
    row-gap: var(--v5-size-space-12);
  }
}

/* v1.38 moves the links of a row closer on every touch screen. */
@media (pointer: coarse) {
  .docs-finance > :deep(.docs-next-links) {
    row-gap: var(--v5-size-space-8);
  }
}

.docs-panels,
.docs-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}

.docs-balance > .docs-panels:not(:last-child) {
  margin-bottom: 14px;
}

@media (min-width: 781px) {
  .docs-pair {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
