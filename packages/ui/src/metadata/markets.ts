import type { J3Selectable } from "../config";
import type { J3ChoiceValue } from "../primitives/options";
import type { ComponentMetadata } from "./component";
import type { J3SegmentedItem } from "./segmented";

// J3FxRate, J3FxConverter, J3AssetRow, J3Watchlist, J3TimeRange, and J3PriceChart metadata
// (C3 rows 42-47; Finance > Markets; promoted from frozen v1.38 finance.js).

export const DEFAULT_FX_FROM_CURRENCIES: readonly string[] = ["USD", "CNY", "PEN", "EUR"];
export const DEFAULT_FX_TO_CURRENCIES: readonly string[] = ["CNY", "USD", "PEN", "EUR"];

export const DEFAULT_TIME_RANGE_OPTIONS: readonly string[] = [
  "1D",
  "7D",
  "1M",
  "3M",
  "6M",
  "YTD",
  "1Y",
  "All",
  "Custom",
];

export const DEFAULT_PRICE_CHART_RANGES: readonly string[] = [
  "1D",
  "7D",
  "1M",
  "3M",
  "6M",
  "YTD",
  "1Y",
  "All",
];

export const DEFAULT_WATCHLIST_TABS = ["Watchlist", "Gainers", "Losers", "All"] as const;
export type J3WatchlistTab = (typeof DEFAULT_WATCHLIST_TABS)[number];

export interface J3FxRateProps {
  /** Base ISO 4217 currency code (e.g. "USD"). The pair shows only when base and quote are both set. */
  base?: string;
  /** Quote ISO 4217 currency code (e.g. "CNY"). The pair shows only when base and quote are both set. */
  quote?: string;
  /** Exchange rate of 1 base currency in quote currency. Without it, or with a non-finite or non-positive value, the card shows the empty state ("No rate quoted"). */
  rate?: number;
  /** Bid quote. The line with bid, ask and spread shows only when both are finite numbers. */
  bid?: number;
  /** Ask quote. The line with bid, ask and spread shows only when both are finite numbers. */
  ask?: number;
  /** Signed percentage change rendered as an unsigned change pill with directional arrow. */
  changePct?: number;
  /** Recent rate points plotted as an inline mini sparkline (sparse holes and non-finite values are ignored). */
  sparkline?: readonly number[];
  /** Quote time label paired with source (e.g. "14:02"). Without it the card leaves out the "As of" part. */
  asOf?: string;
  /** Quote venue or desk source label (e.g. "Interbank mid"). Without it the card names no source. */
  source?: string;
  /** Quote age in minutes; values above 15 automatically switch the card to stale warning styling. Without it only stale marks the quote as old. */
  ageMinutes?: number;
  /** Explicitly mark the quote as stale regardless of ageMinutes. */
  stale?: boolean;
  /** Renders a J3Skeleton card placeholder while the quote is loading. */
  loading?: boolean;
  /** Renders the centred finance empty state ("No rate quoted"). */
  empty?: boolean;
  /** Error message; renders J3ErrorState with Retry that emits retry. */
  error?: string;
  /** Decimal precision for rate, bid and ask formatting, clamped to 2..6 (0 or non-finite falls back to 4). */
  decimals?: number;
  selectable?: J3Selectable;
}

export interface J3FxRateEvents {
  retry: [];
}

export type J3FxRateSlots = Record<never, never>;

export const fxRateMetadata = {
  props: {
    base: { required: false, type: "string", default: "USD" },
    quote: { required: false, type: "string", default: "CNY" },
    rate: { required: false, type: "number" },
    bid: { required: false, type: "number" },
    ask: { required: false, type: "number" },
    changePct: { required: false, type: "number" },
    sparkline: { required: false, type: "readonly number[]" },
    asOf: { required: false, type: "string" },
    source: { required: false, type: "string" },
    ageMinutes: { required: false, type: "number" },
    stale: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    empty: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    decimals: { required: false, type: "number", default: 4 },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FxRateProps, J3FxRateSlots, J3FxRateEvents>;

export interface J3FxConvertPayload {
  readonly amount: number;
  readonly from: string;
  readonly to: string;
  readonly rate: number;
  readonly converted: number;
  readonly fee: number;
}

export interface J3FxConverterProps {
  /** Source amount to convert (non-finite, negative, or out-of-range values clamp or mark the result unavailable). Without it the amount is 0 and the convert button is off. */
  amount?: number;
  /** Source ISO 4217 currency code (v-model:from). */
  from?: string;
  /** Target ISO 4217 currency code (v-model:to). */
  to?: string;
  /** Direct pair rate table keyed as "BASE/QUOTE"; inverse pairs are derived when strictly positive and finite, otherwise the rate shows "—", the result reads "Quote unavailable" and the convert button is off. Without it no cross-currency pair has a rate. */
  rates?: Readonly<Record<string, number>>;
  /** Desk fee percentage deducted before conversion (clamped to 0..100). Without it no fee is taken and the fee line is left out. */
  feePct?: number;
  /** Quote time label (e.g. "14:02"). Without it the card leaves out the "As of" part. */
  asOf?: string;
  /** Quote source label (e.g. "Desk quote"). Without it the card names no source. */
  source?: string;
  /** Quote age in minutes; values above 15 mark the quote stale and prompt a refresh. Without it only stale marks the quote as old. */
  ageMinutes?: number;
  /** Explicitly mark the quote as stale regardless of ageMinutes. */
  stale?: boolean;
  /** BCP 47 tag of the format pasted and dropped text is written in, for example "de-DE" for 1.234,56. It has no fallback; unset, only the kit's 1,234.56 is read. Typing and display do not change. */
  pasteLocale?: string;
  /** Renders a J3Skeleton card placeholder while the quote is loading. */
  loading?: boolean;
  /** Error message; renders J3ErrorState with Retry that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3FxConverterEvents {
  convert: [payload: J3FxConvertPayload];
  "update:amount": [value: number];
  "update:from": [value: string];
  "update:to": [value: string];
  retry: [];
}

export type J3FxConverterSlots = Record<never, never>;

export const fxConverterMetadata = {
  props: {
    amount: { required: false, type: "number", default: 0 },
    from: { required: false, type: "string", default: "USD" },
    to: { required: false, type: "string", default: "CNY" },
    rates: { required: false, type: "Readonly<Record<string, number>>" },
    feePct: { required: false, type: "number" },
    asOf: { required: false, type: "string" },
    source: { required: false, type: "string" },
    ageMinutes: { required: false, type: "number" },
    stale: { required: false, type: "boolean", default: false },
    pasteLocale: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    convert: { payload: ["payload: J3FxConvertPayload"] },
    "update:amount": { payload: ["value: number"] },
    "update:from": { payload: ["value: string"] },
    "update:to": { payload: ["value: string"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3FxConverterProps, J3FxConverterSlots, J3FxConverterEvents>;

export interface J3TimeRangeProps {
  /** Selected time range value (v-model). */
  modelValue?: J3ChoiceValue;
  /** Period choices in display order: strings, numbers, or { label, value, disabled, count } objects. Defaults to ["1D","7D","1M","3M","6M","YTD","1Y","All","Custom"]. */
  options?: readonly J3SegmentedItem[];
  /** Accessible name of the time-range radio group. */
  label?: string;
  /** Disables every period option at 38 % opacity with no tab stop. */
  disabled?: boolean;
  selectable?: J3Selectable;
}

export interface J3TimeRangeEvents {
  "update:modelValue": [value: J3ChoiceValue];
  custom: [];
}

export type J3TimeRangeSlots = Record<never, never>;

export const timeRangeMetadata = {
  props: {
    modelValue: { required: false, type: "string | number", default: "1M" },
    options: { required: false, type: "readonly J3SegmentedItem[]" },
    label: { required: false, type: "string", default: "Time range" },
    disabled: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string | number"] },
    custom: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3TimeRangeProps, J3TimeRangeSlots, J3TimeRangeEvents>;

export interface J3AssetRowSelectPayload {
  readonly code: string;
  readonly name: string;
  readonly amount: number;
}

export interface J3AssetRowProps {
  /** ISO 4217 currency or instrument code rendered in J3CurrencyCoin and as the fallback subtitle (e.g. "USD"). */
  code?: string;
  /** Primary account or instrument name (e.g. "US Dollar Reserve"). Without it the row shows its code. */
  name?: string;
  /** Secondary line beneath the name; defaults to code when omitted, and is left out when the code already stands in for the name. */
  subtitle?: string;
  /** Balance or market value formatted with J3Money (Rulebook §20; non-finite values fall back to 0). */
  amount?: number;
  /** ISO 4217 currency code used to format amount (e.g. "USD", "CNY", "PEN"). */
  currency?: string;
  /** Signed percentage change rendered as an unsigned change pill with a directional arrow. */
  changePct?: number;
  /** Recent series points rendered as a 68 x 22 px mini sparkline (hidden on narrow containers <= 550 px and coarse pointers). */
  sparkline?: readonly number[];
  /** Optional 1-2 character initials shown inside a circular badge (32 px at the default text size, growing with text) instead of J3CurrencyCoin. */
  initials?: string;
  /** Renders the row as an interactive button (default true); false renders a static div row. */
  interactive?: boolean;
  /** Marks the row selected (aria-pressed="true" when interactive) with the v5 hover fill and heading ink. */
  selected?: boolean;
  /** Renders a 2-line J3Skeleton placeholder with avatar while the row is loading. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3AssetRowEvents {
  select: [payload: J3AssetRowSelectPayload];
}

export type J3AssetRowSlots = Record<never, never>;

export const assetRowMetadata = {
  props: {
    code: { required: false, type: "string", default: "USD" },
    name: { required: false, type: "string" },
    subtitle: { required: false, type: "string" },
    amount: { required: false, type: "number", default: 0 },
    currency: { required: false, type: "string", default: "USD" },
    changePct: { required: false, type: "number" },
    sparkline: { required: false, type: "readonly number[]" },
    initials: { required: false, type: "string" },
    interactive: { required: false, type: "boolean", default: true },
    selected: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["payload: J3AssetRowSelectPayload"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3AssetRowProps, J3AssetRowSlots, J3AssetRowEvents>;

export interface J3WatchlistItem {
  readonly id?: string;
  readonly code?: string;
  readonly name?: string;
  readonly subtitle?: string;
  readonly amount?: number;
  readonly currency?: string;
  readonly changePct?: number;
  readonly sparkline?: readonly number[];
  readonly initials?: string;
  readonly interactive?: boolean;
  readonly selected?: boolean;
  readonly watched?: boolean;
}

export interface J3WatchlistSummaryTile {
  readonly label: string;
  readonly value: string | number;
  readonly changePct?: number;
}

export interface J3WatchlistProps {
  /** Tracked accounts or instruments filtered by the active market tab and rendered via J3AssetRow. */
  items?: readonly J3WatchlistItem[];
  /** Up to three market summary tiles rendered in a responsive 3-column strip above the filter bar. */
  summary?: readonly J3WatchlistSummaryTile[];
  /** Active filter tab: "Watchlist", "Gainers", "Losers", or "All" (v-model:tab). */
  tab?: string;
  /** Market quote time label paired with source (e.g. "14:02"). Without it the filter bar leaves out the "As of" part. */
  asOf?: string;
  /** Feed source or delay label (e.g. "Delayed 10 min"). Without it the filter bar names no source. */
  source?: string;
  /** Marks the market feed stale with gold warning styling and "⚠ Stale · as of …" copy, or "⚠ Stale" and the source when there is no time. */
  stale?: boolean;
  /** Renders a 3-line J3Skeleton card placeholder while market data loads. */
  loading?: boolean;
  /** Error message; delegates to J3ErrorState with Retry that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3WatchlistEvents {
  "update:tab": [value: J3WatchlistTab];
  select: [payload: J3AssetRowSelectPayload];
  retry: [];
}

export type J3WatchlistSlots = Record<never, never>;

export const watchlistMetadata = {
  props: {
    items: { required: false, type: "readonly J3WatchlistItem[]" },
    summary: { required: false, type: "readonly J3WatchlistSummaryTile[]" },
    tab: { required: false, type: "string", default: "Watchlist" },
    asOf: { required: false, type: "string" },
    source: { required: false, type: "string" },
    stale: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:tab": { payload: ["value: J3WatchlistTab"] },
    select: { payload: ["payload: J3AssetRowSelectPayload"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3WatchlistProps, J3WatchlistSlots, J3WatchlistEvents>;

export type J3PriceChartMode = "area" | "candlestick";

export interface J3PriceChartPointObject {
  readonly label?: string;
  readonly value?: number;
  readonly open?: number;
  readonly high?: number;
  readonly low?: number;
  readonly close?: number;
}

export type J3PriceChartPoint = number | J3PriceChartPointObject;

export interface J3PriceChartSelectPoint {
  readonly label: string;
  readonly value: number;
}

export type J3PriceChartSelectPayload = J3PriceChartSelectPoint | J3PriceChartPoint;

export interface J3PriceChartProps {
  /** Chart title shown in the plot header and used as the accessible slider/table name. Without it the header shows no title and the accessible name is "Price chart". */
  title?: string;
  /** Visualisation mode: "area" (green/red baseline-split line + area fade) or "candlestick" (OHLC range candles). */
  mode?: J3PriceChartMode;
  /** ISO 4217 currency code used for the live J3Money header, change pill, and table column. */
  currency?: string;
  /** Ordered price observations (numbers or { label, value, open?, high?, low?, close? } objects); fewer than 2 finite points render the centred empty state. */
  points?: readonly J3PriceChartPoint[];
  /** Reference level for the dashed baseline and green/red split; defaults to the first plotted value. */
  baseline?: number;
  /** Active time-range option bound to the embedded J3TimeRange (v-model:range). */
  range?: J3ChoiceValue;
  /** Period options passed to J3TimeRange; defaults to ["1D","7D","1M","3M","6M","YTD","1Y","All"]. Pass [] to hide the range selector. */
  ranges?: readonly J3SegmentedItem[];
  /** Quote time label shown in the freshness strip (e.g. "14:02"). Without it the strip leaves out the "As of" part. */
  asOf?: string;
  /** Optional feed or desk source shown after asOf, or alone when there is no time. */
  source?: string;
  /** Marks the price feed stale with gold warning styling. */
  stale?: boolean;
  /** Plot SVG height in pixels (minimum 120 in area mode, 144 in candlestick mode). */
  height?: number;
  /** Renders a 3-line J3Skeleton card placeholder while history loads. */
  loading?: boolean;
  /** Error message; delegates to J3ErrorState with Retry that emits retry. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3PriceChartEvents {
  "update:range": [value: J3ChoiceValue];
  select: [point: J3PriceChartSelectPayload];
  retry: [];
}

export type J3PriceChartSlots = Record<never, never>;

export const priceChartMetadata = {
  props: {
    title: { required: false, type: "string" },
    mode: { required: false, type: '"area" | "candlestick"', default: "area" },
    currency: { required: false, type: "string", default: "USD" },
    points: { required: false, type: "readonly J3PriceChartPoint[]" },
    baseline: { required: false, type: "number" },
    range: { required: false, type: "string | number", default: "1M" },
    ranges: { required: false, type: "readonly J3SegmentedItem[]" },
    asOf: { required: false, type: "string" },
    source: { required: false, type: "string" },
    stale: { required: false, type: "boolean", default: false },
    height: { required: false, type: "number", default: 180 },
    loading: { required: false, type: "boolean", default: false },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:range": { payload: ["value: string | number"] },
    select: { payload: ["point: J3PriceChartSelectPayload"] },
    retry: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3PriceChartProps, J3PriceChartSlots, J3PriceChartEvents>;
