import { createApp, h, ref } from "vue";
import UI, {
  J3Ledger,
  J3Provider,
  J3Reconcile,
  type J3LedgerEntry,
  type J3LedgerItem,
  type J3ReconcileRecord,
} from "../../src/index";

const LEDGER_ITEMS: readonly J3LedgerItem[] = [
  {
    id: "mv-1",
    day: "Today · Dec 14",
    title: "Container deposit settlement",
    counterparty: "Bramblequay Freight Ltd",
    time: "14:08",
    kind: "out",
    amount: 18400,
    currency: "USD",
    status: "matched",
    statusLabel: "Matched · R12",
    evidence: "Wire #W12",
    showCode: false,
  },
  {
    id: "mv-2",
    day: "Today · Dec 14",
    title: "Inbound retail sweep",
    counterparty: "Larkspur Port Clearing",
    time: "11:42",
    kind: "in",
    amount: 26500,
    currency: "USD",
    status: "settled",
    statusLabel: "Settled",
    evidence: "Receipt #R09",
    showCode: false,
  },
  {
    id: "mv-3",
    day: "Today · Dec 14",
    title: "FX conversion USD → CNY",
    counterparty: "Alderstone Treasury Desk",
    time: "09:15",
    kind: "exchange",
    amount: 10000,
    currency: "USD",
    status: "pending",
    statusLabel: "Pending",
    initials: "MT",
    showCode: true,
  },
  {
    id: "mv-4",
    day: "Yesterday · Dec 13",
    title: "Carton printing balance",
    counterparty: "Tallowbox Packaging Co",
    time: "17:20",
    kind: "out",
    amount: 4320.5,
    currency: "USD",
    status: "matched",
    statusLabel: "Matched",
    evidence: "Inv #SP-441",
    showCode: false,
  },
  {
    id: "mv-5",
    day: "Yesterday · Dec 13",
    title: "Customs brokerage hold",
    counterparty: "Pacific Basin Agency",
    time: "15:05",
    kind: "fee",
    amount: 640,
    currency: "USD",
    status: "declined",
    statusLabel: "Declined",
    initials: "PB",
    showCode: false,
  },
];

const WIRE_W12: J3ReconcileRecord = {
  kind: "Wire W12",
  ref: "MT103-8821",
  title: "Bramblequay deposit wire",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

const RECEIPT_R12: J3ReconcileRecord = {
  kind: "Receipt R12",
  ref: "RCPT-4409",
  title: "Bramblequay incoming credit",
  party: "Coralbay Sample Bank · •••• 9034",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

const WIRE_W14: J3ReconcileRecord = {
  kind: "Wire W14",
  ref: "MT103-8910",
  title: "Tallowbox packaging transfer",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 13",
  amount: 4320.5,
  currency: "USD",
};

const RECEIPT_R14: J3ReconcileRecord = {
  kind: "Receipt R14",
  ref: "RCPT-4421",
  title: "Tallowbox bank receipt",
  party: "East Bay Bank · •••• 7710",
  date: "Dec 13",
  amount: 4295.5,
  currency: "USD",
};

const WIRE_W15: J3ReconcileRecord = {
  kind: "Wire W15",
  ref: "MT103-8944",
  title: "Larkspur customs prepayment",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 9200,
  currency: "USD",
};

const WIRE_W16: J3ReconcileRecord = {
  kind: "Wire W16",
  ref: "MT103-8951",
  title: "Unreferenced supplier payment",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 12",
  amount: 2150,
  currency: "USD",
};

const RECEIPT_R19: J3ReconcileRecord = {
  kind: "Receipt R19",
  ref: "RCPT-4490",
  title: "Unknown credit slip",
  party: "East Bay Bank · •••• 7710",
  date: "Dec 12",
  amount: 2310,
  currency: "USD",
};

const events = ref<string[]>([]);
(window as unknown as { __ledgerEvents?: () => string[]; __clearLedgerEvents?: () => void }).__ledgerEvents = () => [...events.value];
(window as unknown as { __clearLedgerEvents?: () => void }).__clearLedgerEvents = () => {
  events.value = [];
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "ledger-reconcile";

createApp(() =>
  h(J3Provider, null, () =>
    h(
      "div",
      {
        id: "lr-body",
        style: "padding: 24px; display: grid; gap: 24px; max-width: 100%; box-sizing: border-box",
      },
      [
        h(J3Ledger, {
          id: "lg-grouped",
          items: LEDGER_ITEMS,
          currency: "USD",
          grouped: true,
          onSelect: (row: J3LedgerItem) => events.value.push(`select:${row.id}`),
          onEvidence: (row: J3LedgerItem) => events.value.push(`evidence:${row.id}`),
        }),
        h(J3Ledger, {
          id: "lg-scroll",
          items: LEDGER_ITEMS,
          currency: "USD",
          grouped: true,
          height: 220,
          onSelect: (row: J3LedgerItem) => events.value.push(`scroll-select:${row.id}`),
          onEvidence: (row: J3LedgerItem) => events.value.push(`scroll-evidence:${row.id}`),
        }),
        h(J3Ledger, { id: "lg-loading", loading: true }),
        h(J3Ledger, { id: "lg-empty", items: [], empty: "No settlements recorded yet" }),
        h(J3Ledger, {
          id: "lg-error",
          error: "Ledger service unavailable.",
          onRetry: () => events.value.push("ledger:retry"),
        }),
        h("div", { id: "rec-stack", style: "display: grid; min-width: 0; max-width: 100%" }, [
          h(J3Reconcile, {
            id: "rec-matched",
            left: WIRE_W12,
            right: RECEIPT_R12,
            state: "matched",
            note: "Exact amount and reference verified across both statements.",
            onUnlink: () => events.value.push("rec:unlink"),
          }),
          h(J3Reconcile, {
            id: "rec-partial",
            left: WIRE_W14,
            right: RECEIPT_R14,
            state: "partial",
            note: "$25.00 intermediary lifting fee deducted before credit.",
            onResolve: () => events.value.push("rec:resolve"),
            onConfirm: () => events.value.push("rec:confirm"),
          }),
          h(J3Reconcile, {
            id: "rec-awaiting",
            left: WIRE_W15,
            right: null,
            state: "awaiting",
            note: "SWIFT sent 13:45; awaiting beneficiary bank credit slip.",
          }),
          h(J3Reconcile, {
            id: "rec-unmatched",
            left: WIRE_W16,
            right: RECEIPT_R19,
            state: "unmatched",
            note: "Counterparty reference and amount both disagree.",
            onResolve: () => events.value.push("rec:unmatched-resolve"),
          }),
        ]),
        h(J3Reconcile, { id: "rec-loading", loading: true }),
        h(J3Reconcile, {
          id: "rec-error",
          error: "Reconciliation check failed.",
          onRetry: () => events.value.push("rec:retry"),
        }),
        h(J3Reconcile, { id: "rec-empty" }),
        h("div", { style: "width: 260px; max-width: 100%" }, h(J3Ledger, {
          id: "lg-link",
          items: [{ ...LEDGER_ITEMS[0]!, id: "mv-link", evidence: "WeChat payment screenshot from the supplier in Yiwu, page two", evidenceHref: "/evidence/wechat" }],
          currency: "USD",
        })),
        // A401: the same long label as a button and as plain text, and links that open for real.
        h("div", { style: "width: 260px; max-width: 100%" }, h(J3Ledger, {
          id: "lg-button",
          items: [{ ...LEDGER_ITEMS[0]!, id: "mv-button", evidence: "WeChat payment screenshot from the supplier in Yiwu, page two" }],
          currency: "USD",
          onEvidence: (row: J3LedgerItem) => events.value.push(`evidence:${row.id}`),
        })),
        h(J3Ledger, {
          id: "lg-opens",
          items: [
            { ...LEDGER_ITEMS[0]!, id: "mv-local", evidence: "Wire", evidenceHref: "#opened" },
            { ...LEDGER_ITEMS[0]!, id: "mv-external", evidence: "Receipt", evidenceHref: "https://example.invalid/r09" },
            { ...LEDGER_ITEMS[0]!, id: "mv-text", evidence: "Invoice" },
          ],
          currency: "USD",
          onSelect: (row: J3LedgerItem) => events.value.push(`select:${row.id}`),
        }),
        h(J3Ledger, {
          id: "lg-both",
          items: [{ ...LEDGER_ITEMS[0]!, id: "mv-both", evidence: "Wire", evidenceHref: "#both" }],
          currency: "USD",
          onEvidence: (row: J3LedgerItem) => events.value.push(`evidence:${row.id}`),
        }),
        h(J3Ledger, {
          id: "lg-gap",
          items: [
            LEDGER_ITEMS[0]!,
            { id: "gap-1", kind: "gap", label: "Dec 11–13 · 3 days with no movements" },
            { ...LEDGER_ITEMS[3]!, day: "Dec 10" },
            { id: "gap-2", kind: "gap", tone: "warn", label: "Nov 19 – Dec 9 · 21 days not observed" },
            { ...LEDGER_ITEMS[1]!, id: "mv-nov18", day: "Nov 18" },
          ] satisfies readonly J3LedgerEntry[],
          currency: "USD",
          grouped: true,
          onSelect: (row: J3LedgerItem) => events.value.push(`gap-select:${row.id}`),
          onEvidence: (row: J3LedgerItem) => events.value.push(`gap-evidence:${row.id}`),
        }),
        h(J3Ledger, {
          id: "lg-gap-flat",
          items: [
            LEDGER_ITEMS[0]!,
            { id: "gap-flat", kind: "gap", label: "3 days missing" },
            LEDGER_ITEMS[3]!,
          ] satisfies readonly J3LedgerEntry[],
          currency: "USD",
          grouped: false,
        }),
      ],
    ),
  ),
)
  .use(UI)
  .mount(target);
