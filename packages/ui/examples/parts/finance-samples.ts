/* Invented finance data shared by the finance components' Examples and States sections, as in v1.38. */
import type {
  J3AllocationSplitItem,
  J3CashFlowPeriod,
  J3LedgerEntry,
  J3PnLDay,
  J3QuickActionItem,
  J3ReconcileRecord,
  J3StatListItem,
} from "@j3w1/ui";

/* Sample rates, as in J3FxConverter's main example. */
export const fxRates = {
  "USD/CNY": 7.2485,
  "CNY/USD": 0.13796,
  "USD/PEN": 3.742,
  "PEN/USD": 0.26724,
  "EUR/USD": 1.0842,
  "USD/EUR": 0.9223,
  "CNY/PEN": 0.5162,
  "PEN/CNY": 1.9371,
};

export const freshRate = {
  base: "USD", quote: "CNY", rate: 7.2485, bid: 7.2473, ask: 7.2497, changePct: 0.42, asOf: "14:02",
  source: "Interbank mid", ageMinutes: 2, sparkline: [7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485],
};

export const staleRate = {
  base: "EUR", quote: "USD", rate: 1.0842, bid: 1.0835, ask: 1.0849, changePct: 0.15, asOf: "13:20",
  source: "Reference feed", ageMinutes: 42, stale: true, sparkline: [1.081, 1.082, 1.08, 1.083, 1.0835, 1.084, 1.0842],
};

export const ledgerItems: readonly J3LedgerEntry[] = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", evidenceHref: "#main", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", evidenceHref: "#main", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "gap-1", kind: "gap", label: "Dec 11–13 · 3 days with no movements" },
  { id: "mv-4", day: "Dec 10", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", evidenceHref: "#main", showCode: false },
  { id: "mv-5", day: "Dec 10", title: "Customs brokerage hold", counterparty: "Pacific Basin Agency", time: "15:05", kind: "fee", amount: 640, currency: "USD", status: "declined", statusLabel: "Declined", initials: "PB", showCode: false },
  { id: "gap-2", kind: "gap", tone: "warn", label: "Nov 19 – Dec 9 · 21 days not observed" },
  { id: "mv-6", day: "Nov 18", title: "Distributor invoice settle", counterparty: "L. Morales · West Coast", time: "10:30", kind: "in", amount: 12950, currency: "USD", status: "settled", statusLabel: "Settled", initials: "LM", showCode: false },
];

interface ReconcileSample {
  left: J3ReconcileRecord;
  right: J3ReconcileRecord | null;
  state: "matched" | "partial" | "awaiting" | "unmatched";
  note: string;
}

const ourBank = "Alderstone Sample Bank · •••• 4812";
const theirBank = "East Bay Bank · •••• 7710";

export const reconcileSamples: Record<ReconcileSample["state"], ReconcileSample> = {
  matched: {
    left: { kind: "Wire W12", ref: "MT103-8821", title: "Bramblequay deposit wire", party: ourBank, date: "Dec 14", amount: 18400, currency: "USD" },
    right: { kind: "Receipt R12", ref: "RCPT-4409", title: "Bramblequay incoming credit", party: "Coralbay Sample Bank · •••• 9034", date: "Dec 14", amount: 18400, currency: "USD" },
    state: "matched",
    note: "Exact amount and reference verified across both statements.",
  },
  partial: {
    left: { kind: "Wire W14", ref: "MT103-8910", title: "Tallowbox packaging transfer", party: ourBank, date: "Dec 13", amount: 4320.5, currency: "USD" },
    right: { kind: "Receipt R14", ref: "RCPT-4421", title: "Tallowbox bank receipt", party: theirBank, date: "Dec 13", amount: 4295.5, currency: "USD" },
    state: "partial",
    note: "$25.00 intermediary lifting fee deducted before credit.",
  },
  awaiting: {
    left: { kind: "Wire W15", ref: "MT103-8944", title: "Larkspur customs prepayment", party: ourBank, date: "Dec 14", amount: 9200, currency: "USD" },
    right: null,
    state: "awaiting",
    note: "SWIFT sent 13:45; awaiting beneficiary bank credit slip.",
  },
  unmatched: {
    left: { kind: "Wire W16", ref: "MT103-8951", title: "Unreferenced supplier payment", party: ourBank, date: "Dec 12", amount: 2150, currency: "USD" },
    right: { kind: "Receipt R19", ref: "RCPT-4490", title: "Unknown credit slip", party: theirBank, date: "Dec 12", amount: 2310, currency: "USD" },
    state: "unmatched",
    note: "Counterparty reference and amount both disagree.",
  },
};

export const allocation: readonly J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];

export const cashFlow: readonly J3CashFlowPeriod[] = [
  { label: "Jul", in: 42100, out: 31400 },
  { label: "Aug", in: 48900, out: 35200 },
  { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 },
  { label: "Nov", in: 61800, out: 44100 },
  { label: "Dec", in: 53400, out: 32700 },
];

export const assets = [
  { code: "USD", name: "US Dollar Reserve", subtitle: "Alderstone Operating · USD", amount: 84240.5, currency: "USD", changePct: 1.84, sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5] },
  { code: "CNY", name: "Renminbi Settlement", subtitle: "Supplier Clearing · CNY", amount: 305840, currency: "CNY", changePct: 0.62, sparkline: [301000, 302400, 303100, 302900, 304600, 305840] },
  { code: "PEN", name: "Sol Working Account", subtitle: "Retail Treasury · PEN", amount: 41280, currency: "PEN", changePct: -0.45, sparkline: [41900, 41820, 41650, 41700, 41420, 41280] },
];

export const treasuryFigures: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

const dailyResults = [
  1420, -380, 920, 2150, 0, 0, 640, -1120, 1890, 740, 1310, -260, 0, 2480,
  510, -690, 1190, 830, 0, 0, 1640, -410, 980, 1520, 0, 420, -890, 2110,
];

export const pnlDays: readonly J3PnLDay[] = dailyResults.map((amount, index) => ({ day: index + 1, amount }));

/* The assets again, marked for the Watchlist tab, and two that are not watched. */
export const watchlistItems = [
  ...assets.map((asset) => ({ ...asset, watched: true })),
  { code: "EUR", name: "Euro Escrows", subtitle: "Freight Buffer · EUR", amount: 14600, currency: "EUR", changePct: -0.92, sparkline: [14920, 14850, 14790, 14720, 14680, 14600], watched: false },
  { code: "GBP", name: "Sterling Hold", subtitle: "Sample Accounts · GBP", amount: 8940, currency: "GBP", changePct: 0.28, sparkline: [8890, 8900, 8915, 8910, 8925, 8940], watched: false },
];

export const watchlistSummary = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];

export const priceSeries = [
  { label: "Nov 15", value: 118200 },
  { label: "Nov 19", value: 119450 },
  { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 },
  { label: "Dec 01", value: 118900 },
  { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 },
  { label: "Dec 10", value: 123100 },
  { label: "Dec 12", value: 124250 },
  { label: "Dec 14", value: 126480 },
];

export const dailyCandles = [
  { label: "Mon", open: 7.2412, high: 7.2524, low: 7.2398, close: 7.2491 },
  { label: "Tue", open: 7.2491, high: 7.2558, low: 7.2437, close: 7.2462 },
  { label: "Wed", open: 7.2462, high: 7.2512, low: 7.2415, close: 7.2502 },
  { label: "Thu", open: 7.2502, high: 7.2632, low: 7.2468, close: 7.2616 },
  { label: "Fri", open: 7.2616, high: 7.2681, low: 7.2523, close: 7.2564 },
  { label: "Mon 8", open: 7.2564, high: 7.2603, low: 7.2482, close: 7.2519 },
  { label: "Tue 9", open: 7.2519, high: 7.2584, low: 7.2498, close: 7.2572 },
];

/* J3QuickActions draws its own finance icons, such as "add" and "request". */
export const quickActions: readonly J3QuickActionItem[] = [
  { id: "add", label: "Add", icon: "add", tone: "in" },
  { id: "send", label: "Send", icon: "send", tone: "out" },
  { id: "request", label: "Request", icon: "request", tone: "in" },
];
