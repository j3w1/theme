import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3Money and J3CurrencyCoin: monetary amounts and circular currency marks from the frozen v1.38 kit
// (money.js J3Money, finance.js J3CurrencyCoin, numbers.js numberText).

/** The four typographic scales for J3Money: row (12/16), list (14/18), card (20/24) and hero (32/36). */
export type J3MoneySize = "row" | "list" | "card" | "hero";

/** The semantic movement or category of a J3Money amount. */
export type J3MoneyKind =
  | "in"
  | "out"
  | "neutral"
  | "balance"
  | "total"
  | "own"
  | "bill"
  | "credit"
  | "fee"
  | "charge"
  | "loan"
  | "refund";

/** Direction of a change pill or arrow. */
export type J3MoneyChangeDirection = "in" | "out" | "up" | "down" | "flat";

/** A signed change amount or percentage displayed beside a hero J3Money as unsigned figures with one arrow. */
export interface J3MoneyChange {
  pct?: number;
  amount?: number;
  currency?: string;
  dir?: J3MoneyChangeDirection;
}

export interface J3MoneyProps {
  /** Numeric amount in major currency units. */
  amount?: number;
  /** ISO 4217 currency code that sets the symbol and decimal precision. */
  currency?: string;
  /** Accepted for compatibility; grouping (commas) and decimal mark (dot) stay consistent per Rulebook §20. */
  locale?: string;
  /** Movement direction or finance category; omitted infers inflow/outflow from the sign of amount. */
  kind?: J3MoneyKind;
  /** Typographic size: row, list, card or hero. */
  size?: J3MoneySize;
  /** Optional muted suffix shown when code is false. */
  note?: string;
  /** Show the currency code as a non-interactive unit chip beside the amount. */
  code?: boolean;
  /** Hide the digits behind width-preserving dots ("••••"). */
  masked?: boolean;
  /** Add compact horizontal padding for tinted row cells. */
  tint?: boolean;
  /** Dim to 38 % opacity in the note tone and suppress change flashes. */
  disabled?: boolean;
  /** Compatibility flag; movements always show a sign before the symbol. */
  signed?: boolean;
  /** Compatibility flag; amount changes hold a 22 % tint for 600 ms and then ease out over 600 ms once the flash class clears unless masked, disabled, non-finite, or reduced motion is active. */
  flash?: boolean;
  /** Hero-size change pill rendered beneath the figure when unmasked. */
  change?: J3MoneyChange;
  /** Hero-size mini sparkline points rendered beneath the figure. */
  sparkline?: readonly number[];
  selectable?: J3Selectable;
}

export const moneyDefaults = {
  amount: undefined,
  currency: "USD",
  locale: undefined,
  kind: undefined,
  size: "list",
  note: undefined,
  code: false,
  masked: undefined,
  tint: false,
  disabled: false,
  signed: false,
  flash: false,
  change: undefined,
  sparkline: undefined,
  selectable: undefined,
} as const satisfies Partial<J3MoneyProps>;

export const moneyMetadata = {
  props: {
    amount: { required: false, type: "number" },
    currency: { required: false, type: "string", default: moneyDefaults.currency },
    locale: { required: false, type: "string" },
    kind: {
      required: false,
      type: '"in" | "out" | "neutral" | "balance" | "total" | "own" | "bill" | "credit" | "fee" | "charge" | "loan" | "refund"',
    },
    size: { required: false, type: '"row" | "list" | "card" | "hero"', default: moneyDefaults.size },
    note: { required: false, type: "string" },
    code: { required: false, type: "boolean", default: moneyDefaults.code },
    masked: { required: false, type: "boolean" },
    tint: { required: false, type: "boolean", default: moneyDefaults.tint },
    disabled: { required: false, type: "boolean", default: moneyDefaults.disabled },
    signed: { required: false, type: "boolean", default: moneyDefaults.signed },
    flash: { required: false, type: "boolean", default: moneyDefaults.flash },
    change: { required: false, type: "J3MoneyChange" },
    sparkline: { required: false, type: "readonly number[]" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3MoneyProps, Record<never, never>, Record<never, never>>;

export interface J3CurrencyCoinProps {
  /** The front currency code (e.g. "USD"); falls back to "USD" only when empty or omitted, while unknown or short codes are uppercased and sliced up to 3 characters (e.g. "XTS" -> "XTS", "a" -> "A"). */
  code?: string;
  /** Optional second currency code rendered behind the front coin for an FX pair. */
  quote?: string;
  /** Circle diameter in pixels, clamped to 16..48 (finite negatives clamp to 16; omitted, 0, or non-finite fall back to 28). */
  size?: number;
  /** Show up to 3 uppercase characters of the code on a single known coin; pairs prefer symbols while unknown codes always show up to 3 uppercase characters (e.g. "XTS" -> "XTS", "a" -> "A"). */
  showCode?: boolean;
  selectable?: J3Selectable;
}

export const currencyCoinDefaults = {
  code: "USD",
  quote: undefined,
  size: 28,
  showCode: false,
  selectable: undefined,
} as const satisfies Partial<J3CurrencyCoinProps>;

export const currencyCoinMetadata = {
  props: {
    code: { required: false, type: "string", default: currencyCoinDefaults.code },
    quote: { required: false, type: "string" },
    size: { required: false, type: "number", default: currencyCoinDefaults.size },
    showCode: { required: false, type: "boolean", default: currencyCoinDefaults.showCode },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3CurrencyCoinProps, Record<never, never>, Record<never, never>>;

export interface CurrencyCoinMeta {
  readonly sym: string;
  readonly coinSym?: string;
  readonly name: string;
  readonly variant: string;
}

export const CURRENCY_COIN_META: Readonly<Record<string, CurrencyCoinMeta>> = {
  USD: { sym: "$", name: "US Dollar", variant: "usd" },
  CNY: { sym: "¥", coinSym: "CN¥", name: "Chinese Yuan", variant: "cny" },
  PEN: { sym: "S/", name: "Peruvian Sol", variant: "pen" },
  EUR: { sym: "€", name: "Euro", variant: "eur" },
  GBP: { sym: "£", name: "British Pound", variant: "gbp" },
  JPY: { sym: "¥", coinSym: "JP¥", name: "Japanese Yen", variant: "jpy" },
  HKD: { sym: "HK$", name: "Hong Kong Dollar", variant: "hkd" },
  SGD: { sym: "S$", name: "Singapore Dollar", variant: "sgd" },
  CHF: { sym: "Fr", name: "Swiss Franc", variant: "chf" },
};

export const DEFAULT_CURRENCY_COIN: CurrencyCoinMeta = {
  sym: "¤",
  name: "Currency",
  variant: "default",
};

/** Clamps a currency coin diameter to 16..48 px (finite negatives clamp to 16 px; omitted, 0, or non-finite fall back to 28 px). */
export function clampCoinSize(size: number | undefined): number {
  if (size === undefined || size === null) return 28;
  const n = Number(size);
  if (!Number.isFinite(n) || n === 0) return 28;
  return Math.max(16, Math.min(48, n));
}

/** Pixel font size for a coin label so 1-, 2- and 3-character marks stay readable without clipping inside the circle. */
export function coinFontSize(size: number, label: string): number {
  const ratio = label.length > 2 ? 0.37 : label.length > 1 ? 0.43 : 0.54;
  return Math.round(size * ratio);
}
