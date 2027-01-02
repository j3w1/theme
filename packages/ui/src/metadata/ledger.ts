import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

// J3Ledger and J3Reconcile: day-grouped financial ledger and side-by-side wire/receipt
// reconciliation promoted from frozen v1.38 (finance.js:369-532).

export type J3LedgerStatus =
  | "matched"
  | "settled"
  | "confirmed"
  | "pending"
  | "awaiting"
  | "partial"
  | "declined"
  | "unmatched"
  | "failed"
  | (string & {});

export interface J3LedgerItem {
  id?: string | number;
  day?: string;
  title: string;
  counterparty?: string;
  time?: string;
  kind?: string;
  amount: number;
  currency?: string;
  status?: J3LedgerStatus;
  statusLabel?: string;
  evidence?: string;
  /** Address of the evidence. A plain click opens it unless the app listens to `evidence`; a refused address counts as none. */
  evidenceHref?: string;
  initials?: string;
  avatar?: boolean | string;
  showCode?: boolean;
  [key: string]: unknown;
}

export type J3LedgerGapTone = "quiet" | "warn";

export interface J3LedgerGap {
  id?: string | number;
  /** Marks the entry as a full-width gap divider instead of a movement row. */
  kind: "gap";
  /** Optional text centred inside the break; overrides the default text generated from `days`. */
  label?: string;
  /** Number of missing days; generates `"N days with no movements"` (quiet) or `"N days missing from the records"` (warn), singular for 1 day, when `label` is omitted. */
  days?: number;
  /** Visual prominence: "quiet" (default) for days with no movements, or "warn" for records missing with warning gold and a warning icon. */
  tone?: J3LedgerGapTone;
  [key: string]: unknown;
}

export type J3LedgerEntry = J3LedgerItem | J3LedgerGap;

export interface J3LedgerProps {
  /** Financial movement rows and optional gap dividers (`{ kind: "gap", label }`) to display. */
  items?: readonly J3LedgerEntry[];
  /** Fallback ISO 4217 currency code when a row omits currency. */
  currency?: string;
  /** Group rows under sticky day headers with net day totals when rows carry a day. Rows without a day come first, with no header and no total. */
  grouped?: boolean;
  /** Accessible name for the movements list and optional scroll region. */
  label?: string;
  /** Optional viewport height in pixels; wraps the list in a J3ScrollArea. */
  height?: number;
  /** Render three avatar-equipped J3Skeleton placeholders inside the framed card. */
  loading?: boolean;
  /** Error message rendered through J3ErrorState with a Retry button. */
  error?: string;
  /** Custom title for the centred finance empty state when items is empty. */
  empty?: string;
  selectable?: J3Selectable;
}

export interface J3LedgerEvents {
  select: [row: J3LedgerItem];
  evidence: [row: J3LedgerItem];
  retry: [];
}

export const ledgerDefaults = {
  items: undefined,
  currency: "USD",
  grouped: true,
  label: "Ledger movements",
  height: undefined,
  loading: false,
  error: undefined,
  empty: undefined,
  selectable: undefined,
} as const satisfies Partial<J3LedgerProps>;

export const ledgerMetadata = {
  props: {
    items: { required: false, type: "readonly J3LedgerEntry[]" },
    currency: { required: false, type: "string", default: "USD" },
    grouped: { required: false, type: "boolean", default: true },
    label: { required: false, type: "string", default: "Ledger movements" },
    height: { required: false, type: "number" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    empty: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["row: J3LedgerItem"] },
    evidence: { payload: ["row: J3LedgerItem"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3LedgerProps, Record<never, never>, J3LedgerEvents>;

export const LEDGER_STATUS_MAP: Readonly<Record<string, readonly [J3StatusState, string]>> = {
  matched: ["ok", "Matched"],
  settled: ["ok", "Settled"],
  confirmed: ["ok", "Confirmed"],
  pending: ["queued", "Pending"],
  awaiting: ["waiting", "Awaiting"],
  partial: ["warning", "Partial"],
  declined: ["absent", "Declined"],
  unmatched: ["failed", "Unmatched"],
  failed: ["failed", "Failed"],
};

/** Undefined for a missing status: the row then shows none. */
export function resolveLedgerStatus(status: string | undefined): readonly [J3StatusState, string] | undefined {
  if (!status) return undefined;
  if (Object.hasOwn(LEDGER_STATUS_MAP, status)) {
    return LEDGER_STATUS_MAP[status]!;
  }
  return ["queued", status];
}

export function ledgerInitials(name: string | undefined): string {
  const result = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return result || "?";
}

export function normalizeCurrency(currency: string | undefined, fallback = "USD"): string {
  const trimmed = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  if (trimmed) return trimmed;
  const fallbackTrimmed = typeof fallback === "string" ? fallback.trim().toUpperCase() : "";
  return fallbackTrimmed || "USD";
}

export function currencyFractionDigits(currency: string): number {
  try {
    const nf = new Intl.NumberFormat("en-US", { style: "currency", currency });
    const digits = nf.resolvedOptions().maximumFractionDigits;
    return typeof digits === "number" && Number.isFinite(digits) ? digits : 2;
  } catch {
    return 2;
  }
}

function roundToCurrency(value: number, currency: string): number {
  const digits = currencyFractionDigits(currency);
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export interface J3LedgerDayTotal {
  readonly currency: string;
  net: number;
}

export interface J3LedgerDayGroup {
  /** Empty for the rows that name no day. */
  readonly day: string;
  readonly rows: J3LedgerItem[];
  readonly totals: J3LedgerDayTotal[];
  net: number;
  readonly cur: string;
}

export type J3LedgerSection =
  | { readonly type: "day"; readonly group: J3LedgerDayGroup }
  | { readonly type: "gap"; readonly gap: J3LedgerGap };

export function isLedgerGap(entry: J3LedgerEntry): entry is J3LedgerGap {
  return entry.kind === "gap";
}

/** Resolves the visible label for a gap divider: explicit `label` first, else default wording from `days`. */
export function formatLedgerGapLabel(gap: J3LedgerGap): string {
  const explicit = typeof gap.label === "string" ? gap.label.trim() : "";
  if (explicit) return explicit;
  if (typeof gap.days === "number" && Number.isFinite(gap.days) && gap.days >= 1) {
    const count = Math.trunc(gap.days);
    const unit = count === 1 ? "day" : "days";
    const text = String(count).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return gap.tone === "warn" ? `${text} ${unit} missing from the records` : `${text} ${unit} with no movements`;
  }
  return "";
}

function finalizeDayGroup(group: J3LedgerDayGroup): void {
  if (!group.totals.length) {
    group.totals.push({ currency: group.cur, net: 0 });
  } else {
    for (const total of group.totals) {
      total.net = roundToCurrency(total.net, total.currency);
    }
  }
  group.net = group.totals[0]!.net;
}

interface LedgerGroupEntry {
  group: J3LedgerDayGroup;
  byCurrency: Map<string, J3LedgerDayTotal>;
}

/** Group movement rows by day while keeping gap entries in place between day groups. Rows without a day come first. */
export function groupLedgerSections(
  items: readonly J3LedgerEntry[],
  fallbackCurrency = "USD",
): J3LedgerSection[] {
  const sections: J3LedgerSection[] = [];
  const allGroups: J3LedgerDayGroup[] = [];
  let undatedEntry: LedgerGroupEntry | null = null;
  let byDay = new Map<string, LedgerGroupEntry>();

  for (const item of items) {
    if (isLedgerGap(item)) {
      sections.push({ type: "gap", gap: item });
      byDay = new Map();
      continue;
    }
    const day = item.day || "";
    const rowCurrency = normalizeCurrency(item.currency, fallbackCurrency);
    let entry: LedgerGroupEntry | undefined = day ? byDay.get(day) : undatedEntry ?? undefined;
    if (!entry) {
      const group: J3LedgerDayGroup = { day, rows: [], totals: [], net: 0, cur: rowCurrency };
      entry = { group, byCurrency: new Map() };
      allGroups.push(group);
      if (day) {
        byDay.set(day, entry);
        sections.push({ type: "day", group });
      } else {
        undatedEntry = entry;
        sections.unshift({ type: "day", group });
      }
    }
    entry.group.rows.push(item);
    if (item.status !== "declined") {
      const amount = typeof item.amount === "number" && Number.isFinite(item.amount) ? item.amount : 0;
      const signedVal = item.kind === "out" ? -Math.abs(amount) : item.kind === "in" ? Math.abs(amount) : amount;
      let total = entry.byCurrency.get(rowCurrency);
      if (!total) {
        total = { currency: rowCurrency, net: 0 };
        entry.byCurrency.set(rowCurrency, total);
        entry.group.totals.push(total);
      }
      total.net += signedVal;
    }
  }

  for (const group of allGroups) {
    finalizeDayGroup(group);
  }
  return sections;
}

/** Rows without a day come first, so they never read as part of the day above them. */
export function groupLedgerItems(
  items: readonly J3LedgerItem[],
  fallbackCurrency = "USD",
): J3LedgerDayGroup[] {
  return groupLedgerSections(items, fallbackCurrency)
    .filter((section): section is { readonly type: "day"; readonly group: J3LedgerDayGroup } => section.type === "day")
    .map((section) => section.group);
}

// --- J3Reconcile ---

export type J3ReconcileState = "matched" | "partial" | "awaiting" | "unmatched";

export interface J3ReconcileRecord {
  kind?: string;
  ref?: string;
  title?: string;
  party?: string;
  date?: string;
  account?: string;
  amount: number;
  currency?: string;
  [key: string]: unknown;
}

export interface J3ReconcileProps {
  /** Outgoing wire or left-hand record to compare. */
  left?: J3ReconcileRecord | null;
  /** Counterpart receipt or right-hand record to compare. */
  right?: J3ReconcileRecord | null;
  /** Match status driving the link line colour, glyph, default note, and actions. Without it the pair reads as Unmatched and has no default note, so a missing status never claims a match. */
  state?: J3ReconcileState;
  /** Optional reconciliation note; shown in the footer alongside state actions. */
  note?: string;
  /** Render a three-line J3Skeleton placeholder. */
  loading?: boolean;
  /** Error message rendered through J3ErrorState with a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3ReconcileEvents {
  confirm: [];
  unlink: [];
  resolve: [];
  retry: [];
}

export const reconcileDefaults = {
  left: undefined,
  right: undefined,
  state: undefined,
  note: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ReconcileProps>;

export const reconcileMetadata = {
  props: {
    left: { required: false, type: "J3ReconcileRecord | null" },
    right: { required: false, type: "J3ReconcileRecord | null" },
    state: { required: false, type: '"matched" | "partial" | "awaiting" | "unmatched"' },
    note: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    confirm: { payload: [] },
    unlink: { payload: [] },
    resolve: { payload: [] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ReconcileProps, Record<never, never>, J3ReconcileEvents>;

export interface J3ReconcileStateConfig {
  readonly st: J3StatusState;
  readonly glyph: string;
  readonly label: string;
  readonly cls: string;
}

export const RECONCILE_STATE_MAP: Readonly<Record<J3ReconcileState, J3ReconcileStateConfig>> = {
  matched: { st: "ok", glyph: "✓", label: "Matched", cls: "j3-reconcile--matched" },
  partial: { st: "warning", glyph: "◐", label: "Partial match", cls: "j3-reconcile--partial" },
  awaiting: { st: "idle", glyph: "○", label: "Awaiting receipt", cls: "j3-reconcile--awaiting" },
  unmatched: { st: "failed", glyph: "✕", label: "Unmatched", cls: "j3-reconcile--unmatched" },
};

/** The state the app gave, or undefined for a missing or unknown one: the pair then reads as Unmatched without a note. */
export function knownReconcileState(state: string | undefined): J3ReconcileState | undefined {
  return state && Object.hasOwn(RECONCILE_STATE_MAP, state) ? state as J3ReconcileState : undefined;
}

export function resolveReconcileState(state: string | undefined): J3ReconcileStateConfig {
  return RECONCILE_STATE_MAP[knownReconcileState(state) ?? "unmatched"];
}

export function reconcileDiff(
  left: J3ReconcileRecord | null | undefined,
  right: J3ReconcileRecord | null | undefined,
): number | null {
  if (!left || !right) return null;
  const leftCur = normalizeCurrency(left.currency);
  const rightCur = normalizeCurrency(right.currency);
  if (leftCur !== rightCur) return null;
  const leftAmt = typeof left.amount === "number" && Number.isFinite(left.amount) ? left.amount : Number.NaN;
  const rightAmt = typeof right.amount === "number" && Number.isFinite(right.amount) ? right.amount : Number.NaN;
  if (!Number.isFinite(leftAmt) || !Number.isFinite(rightAmt)) return null;
  return roundToCurrency(rightAmt - leftAmt, leftCur);
}

export function reconcileNote(state: string | undefined, note: string | undefined): string {
  if (note) return note;
  if (state === "partial") return "Amount differs; check bank fees or split settlement.";
  if (state === "awaiting") return "Awaiting counterpart confirmation.";
  if (state === "unmatched") return "Reference does not match any open receipt.";
  return "Verified against counterpart evidence.";
}
