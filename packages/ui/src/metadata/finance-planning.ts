import { computed, onMounted, watch, type Ref } from "vue";
import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3StatusState } from "./display";

// J3AllocationSplit, J3CashFlow, J3Budget, and J3PnLCalendar: finance planning and ledger
// visualization components promoted from frozen v1.38 (finance.js:534-644, 940-1023; operations.js:56-77).

export const ALLOCATION_COLOR_ROLES = [
  "money-in",
  "gold",
  "violet",
  "rose",
  "accent",
  "heading",
] as const;

export type J3AllocationSplitColorRole = (typeof ALLOCATION_COLOR_ROLES)[number];

export const ALLOCATION_COLOR_MAP: Readonly<Record<J3AllocationSplitColorRole, string>> = {
  "money-in": "var(--color-v5-money-in)",
  gold: "var(--color-v5-gold)",
  violet: "var(--color-v5-violet)",
  rose: "var(--color-v5-rose)",
  accent: "var(--color-v5-accent)",
  heading: "var(--color-v5-heading)",
};

export const ALLOCATION_RUNTIME_TOKENS: readonly string[] = [
  "--color-v5-money-in",
  "--color-v5-gold",
  "--color-v5-violet",
  "--color-v5-rose",
  "--color-v5-accent",
  "--color-v5-heading",
];

/**
 * Resolves an item's colour role strictly against v1.38's approved 6-role set (no blue, zero CSS colour injection).
 * Unknown strings or arbitrary CSS values are ignored and fall back to the default cycle order.
 */
export function resolveAllocationColor(color: unknown, index: number): string {
  if (typeof color === "string" && Object.hasOwn(ALLOCATION_COLOR_MAP, color)) {
    return ALLOCATION_COLOR_MAP[color as J3AllocationSplitColorRole];
  }
  const role = ALLOCATION_COLOR_ROLES[((index % ALLOCATION_COLOR_ROLES.length) + ALLOCATION_COLOR_ROLES.length) % ALLOCATION_COLOR_ROLES.length]!;
  return ALLOCATION_COLOR_MAP[role];
}

export function normalizeFinanceCurrency(currency: string | undefined, fallback = "USD"): string {
  const trimmed = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  if (trimmed) return trimmed;
  const fallbackTrimmed = typeof fallback === "string" ? fallback.trim().toUpperCase() : "";
  return fallbackTrimmed || "USD";
}

export function useMixedFinanceCurrencies(
  component: string,
  currency: Readonly<Ref<string>>,
  rows: Readonly<Ref<readonly { currency?: string }[]>>,
) {
  const mixed = computed(() =>
    rows.value.some((row) => normalizeFinanceCurrency(row.currency, currency.value) !== currency.value),
  );
  if ((import.meta as ImportMeta & { env: { DEV: boolean } }).env.DEV) {
    let warned = false;
    onMounted(() => {
      watch(mixed, (value) => {
        if (value && !warned) {
          warned = true;
          console.warn(`[${component}] Mixed currencies. Supply amounts in ${currency.value} to show a total.`);
        }
      }, { immediate: true });
    });
  }
  return mixed;
}

export function finiteAmount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

// --- J3AllocationSplit ---

export interface J3AllocationSplitItem {
  id?: string | number;
  label: string;
  amount: number;
  currency?: string;
  kind?: string;
  /** Approved v5 colour role from the v1.38 allocation cycle (no blue, no arbitrary CSS colour strings). */
  color?: J3AllocationSplitColorRole;
  [key: string]: unknown;
}

export interface J3AllocationSplitProps {
  /** Card and table heading describing the allocation breakdown. */
  title?: string;
  /** ISO 4217 currency code for the total and fallback for rows without a currency. */
  currency?: string;
  /** Category slices contributing to the proportional bar and tabular breakdown list. */
  items?: readonly J3AllocationSplitItem[];
  /** Render a four-line J3Skeleton placeholder inside the framed card. */
  loading?: boolean;
  /** Error message rendered through J3ErrorState with a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3AllocationSplitEvents {
  select: [item: J3AllocationSplitItem];
  retry: [];
}

export const allocationSplitDefaults = {
  title: "Allocation",
  currency: "USD",
  items: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3AllocationSplitProps>;

export const allocationSplitMetadata = {
  props: {
    title: { required: false, type: "string", default: "Allocation" },
    currency: { required: false, type: "string", default: "USD" },
    items: { required: false, type: "readonly J3AllocationSplitItem[]" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3AllocationSplitItem"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3AllocationSplitProps, Record<never, never>, J3AllocationSplitEvents>;

// --- J3CashFlow ---

export interface J3CashFlowPeriod {
  label: string;
  /** Incoming and outgoing magnitudes. Direction comes from the field. */
  in: number;
  out: number;
  currency?: string;
  [key: string]: unknown;
}

export interface J3CashFlowProps {
  /** Heading for the grouped bar chart and its table view. */
  title?: string;
  /** ISO 4217 currency code for totals and period readouts. */
  currency?: string;
  /** Ordered period buckets with incoming and outgoing totals. */
  periods?: readonly J3CashFlowPeriod[];
  /** Render a three-line J3Skeleton placeholder inside the framed card. */
  loading?: boolean;
  /** Error message rendered through J3ErrorState with a Retry button. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3CashFlowEvents {
  select: [period: J3CashFlowPeriod];
  retry: [];
}

export const cashFlowDefaults = {
  title: "Cash flow",
  currency: "USD",
  periods: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3CashFlowProps>;

export const cashFlowMetadata = {
  props: {
    title: { required: false, type: "string", default: "Cash flow" },
    currency: { required: false, type: "string", default: "USD" },
    periods: { required: false, type: "readonly J3CashFlowPeriod[]" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["period: J3CashFlowPeriod"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3CashFlowProps, Record<never, never>, J3CashFlowEvents>;

// --- J3Budget ---

export type J3BudgetVariant = "bar" | "ring" | "both";

export interface J3BudgetProps {
  /** Name of the spending cap or category being tracked. Without it the card is named "Budget". */
  label?: string;
  /** Amount spent so far in the current period. */
  spent?: number;
  /** Total spending limit for the period. Without it, or with a value <= 0, the card shows the empty state ("No budget cap set"). */
  limit?: number;
  /** ISO 4217 currency code for spent, limit, and remaining figures. */
  currency?: string;
  /** Visual layout: progress bar, circular ring, or both together. */
  variant?: J3BudgetVariant;
  /** Optional subtitle describing the budget window (for example "Dec 2026 · day 14 of 31"). Without it the subtitle is left out. */
  period?: string;
  /** Expected spend-to-date percentage (0–100) drawn as a vertical marker on the bar. */
  pacePct?: number;
  /** Render a three-line J3Skeleton placeholder inside the framed card. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export const budgetDefaults = {
  label: "Budget",
  spent: 0,
  limit: undefined,
  currency: "USD",
  variant: "both",
  period: undefined,
  pacePct: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3BudgetProps>;

export const BUDGET_RUNTIME_TOKENS: readonly string[] = [
  "--color-v5-track",
  "--color-v5-money-in",
  "--color-v5-gold",
  "--color-v5-accent",
];

export const budgetMetadata = {
  props: {
    label: { required: false, type: "string", default: "Budget" },
    spent: { required: false, type: "number", default: 0 },
    limit: { required: false, type: "number" },
    currency: { required: false, type: "string", default: "USD" },
    variant: { required: false, type: '"bar" | "ring" | "both"', default: "both" },
    period: { required: false, type: "string" },
    pacePct: { required: false, type: "number" },
    loading: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3BudgetProps, Record<never, never>, Record<never, never>>;

export interface J3BudgetResolvedState {
  readonly st: J3StatusState;
  readonly text: "On track" | "Near limit" | "Over budget";
  readonly color: string;
  readonly pct: number;
  readonly clamped: number;
  readonly remaining: number;
}

export function resolveBudgetState(
  spent: number,
  limit: number,
  pacePct?: number,
): J3BudgetResolvedState {
  const safeSpent = finiteAmount(spent);
  const safeLimit = finiteAmount(limit);
  const pct = safeLimit > 0 ? Math.max(0, (safeSpent / safeLimit) * 100) : 0;
  const clamped = Math.min(100, pct);
  const remaining = safeLimit - safeSpent;
  const hasPace = typeof pacePct === "number" && Number.isFinite(pacePct);
  if (pct >= 100) {
    return { st: "failed", text: "Over budget", color: "var(--color-v5-accent)", pct, clamped, remaining };
  }
  if (hasPace ? pct > pacePct + 8 : pct >= 82) {
    return { st: "warning", text: "Near limit", color: "var(--color-v5-gold)", pct, clamped, remaining };
  }
  return { st: "ok", text: "On track", color: "var(--color-v5-money-in)", pct, clamped, remaining };
}

// --- J3PnLCalendar ---

export interface J3PnLDay {
  day: number;
  amount: number;
  currency?: string;
  [key: string]: unknown;
}

export interface J3PnLCalendarProps {
  /** Month label rendered in the header and day readouts (for example "Dec 2026"). Without it the header names no month and a day shows only its number. */
  month?: string;
  /** ISO 4217 currency code for net and selected-day totals. */
  currency?: string;
  /** Daily profit/loss entries rendered across the 7-column calendar heat map. Entries for the same day add up, separately for each currency. */
  days?: readonly J3PnLDay[];
  /** Leading weekday offset (0 = Sun .. 6 = Sat) before day 1. Without it day 1 sits under Sunday, so pass the weekday the month starts on. */
  startOffset?: number;
  /** Render a two-line J3Skeleton placeholder inside the framed card. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3PnLCalendarEvents {
  /** The chosen day with its total. A day with several currencies gives the total of the currency listed first. */
  select: [day: J3PnLDay];
}

export const pnlCalendarDefaults = {
  month: undefined,
  currency: "USD",
  days: undefined,
  startOffset: 0,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3PnLCalendarProps>;

export const PNL_CALENDAR_RUNTIME_TOKENS: readonly string[] = [
  "--color-v5-money-in",
  "--color-v5-money-out",
  "--color-v5-canvas",
  "--color-v5-track",
];

export const pnlCalendarMetadata = {
  props: {
    month: { required: false, type: "string" },
    currency: { required: false, type: "string", default: "USD" },
    days: { required: false, type: "readonly J3PnLDay[]" },
    startOffset: { required: false, type: "number", default: 0 },
    loading: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["day: J3PnLDay"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3PnLCalendarProps, Record<never, never>, J3PnLCalendarEvents>;

export interface PnLCellPaint {
  readonly kind: "in" | "out" | "flat";
  readonly level: number;
  readonly background: string;
  readonly ink: string;
}

/**
 * Maps a daily P&L amount to approved v5 tokens matching v1.38 operations.js:62-64.
 * A150 (decision 193): this helper's old 33 % loss cap gave 4.495:1. A 32 % cap keeps the text at 4.596:1.
 */
export function resolvePnLCellPaint(amount: number, peak: number): PnLCellPaint {
  const n = finiteAmount(amount);
  if (!n) return { kind: "flat", level: 0, background: "var(--color-v5-track)", ink: "" };
  const safePeak = peak > 0 && Number.isFinite(peak) ? peak : 1;
  const rawLevel = Math.round((34 * Math.abs(n)) / safePeak) + 8;
  if (n < 0) {
    const level = Math.min(32, rawLevel);
    return {
      kind: "out",
      level,
      background: `color-mix(in srgb, var(--color-v5-money-out) ${level}%, var(--color-v5-canvas))`,
      ink: "var(--color-v5-money-out)",
    };
  }
  const level = Math.min(42, rawLevel);
  return {
    kind: "in",
    level,
    background: `color-mix(in srgb, var(--color-v5-money-in) ${level}%, var(--color-v5-canvas))`,
    ink: "var(--color-v5-money-in)",
  };
}
