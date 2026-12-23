import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3MoneyChange } from "./money";

// J3BalanceHero, J3AmountField and J3QuickActions: finance amount components promoted from frozen v1.38
// (finance.js:150 J3AmountField, :329 J3BalanceHero, :879 J3QuickActions).

export interface J3BalanceHeroProps {
  /** Heading shown in the card title row. */
  label?: string;
  /** Primary balance in major currency units. */
  amount?: number;
  /** ISO 4217 currency code for the primary balance. */
  currency?: string;
  /** Optional secondary approximate conversion amount in major currency units. */
  approxAmount?: number;
  /** ISO 4217 currency code for the approximate conversion line. */
  approxCurrency?: string;
  /** Today's signed change amount and/or percentage, rendered as unsigned figures with one arrow. */
  change?: J3MoneyChange;
  /** Optional trend points rendered as a mini sparkline beside the change pill. */
  sparkline?: readonly number[];
  /** Timestamp label of the most recent update (e.g. "14:02"). */
  asOf?: string;
  /** Marks the freshness stamp stale with warning gold tone and warning glyph. */
  stale?: boolean;
  /** Renders a two-line J3Skeleton placeholder inside the card. */
  loading?: boolean;
  /** Renders the centred finance empty block inside the card. */
  empty?: boolean;
  /** Error message shown via J3ErrorState with a Retry action inside the card. */
  error?: string;
  selectable?: J3Selectable;
}

export interface J3BalanceHeroEvents {
  /** Emitted when the user activates Retry in the error state. */
  retry: [];
  /** Emitted when the privacy eye toggles, with the new scoped or session masking state. */
  privacy: [masked: boolean];
}

export interface J3BalanceHeroSlots {
  /** Optional actions row rendered in the card footer below the balance. */
  actions?(): unknown;
}

export const balanceHeroDefaults = {
  label: "Total balance",
  amount: 0,
  currency: "USD",
  approxAmount: undefined,
  approxCurrency: undefined,
  change: undefined,
  sparkline: undefined,
  asOf: undefined,
  stale: false,
  loading: false,
  empty: false,
  error: undefined,
  selectable: undefined,
} as const satisfies Partial<J3BalanceHeroProps>;

export const balanceHeroMetadata = {
  props: {
    label: { required: false, type: "string", default: balanceHeroDefaults.label },
    amount: { required: false, type: "number", default: balanceHeroDefaults.amount },
    currency: { required: false, type: "string", default: balanceHeroDefaults.currency },
    approxAmount: { required: false, type: "number" },
    approxCurrency: { required: false, type: "string" },
    change: { required: false, type: "J3MoneyChange" },
    sparkline: { required: false, type: "readonly number[]" },
    asOf: { required: false, type: "string" },
    stale: { required: false, type: "boolean", default: balanceHeroDefaults.stale },
    loading: { required: false, type: "boolean", default: balanceHeroDefaults.loading },
    empty: { required: false, type: "boolean", default: balanceHeroDefaults.empty },
    error: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    actions: { props: [] },
  },
  events: {
    retry: { payload: [] },
    privacy: { payload: ["masked: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3BalanceHeroProps, J3BalanceHeroSlots, J3BalanceHeroEvents>;

export const DEFAULT_AMOUNT_CURRENCIES: readonly string[] = /* @__PURE__ */ Object.freeze(["USD", "CNY", "PEN", "EUR", "GBP"]);

export interface J3AmountFieldProps {
  /** Numeric amount in major currency units, for v-model. */
  modelValue?: number;
  /** Selected ISO 4217 currency code, for v-model:currency. */
  currency?: string;
  /** Currency codes available in the selector; an unavailable selection falls back to the first code and emits update:currency. A single code shows a fixed coin. */
  currencies?: readonly string[];
  /** Visible label above the amount box (omitted when nested inside a J3Field). */
  label?: string;
  /** Supporting hint shown beneath the field when no error is active. */
  hint?: string;
  /** Explicit validation error message; takes precedence over the built-in max-limit message. */
  error?: string;
  /** Optional upper limit in major currency units; compared exactly against the bound amount. The Max shortcut rounds down to whole cents. */
  max?: number;
  /** Optional preset amounts in major currency units rendered as secondary quick-pick buttons. */
  quickAmounts?: readonly number[];
  /** Disables the input, currency selector, Max shortcut and quick chips at 38 % opacity. */
  disabled?: boolean;
  /** Keeps the input focusable and copyable while blocking edits, paste, currency changes and presets. */
  readonly?: boolean;
  /** Sets required on the native input; an enclosing required J3Field does the same. */
  required?: boolean;
  /** Renders a two-line J3Skeleton placeholder in place of the field. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3AmountFieldEvents {
  "update:modelValue": [value: number];
  "update:currency": [currency: string];
}

export interface J3AmountFieldMethods {
  focus(): void;
}

export const amountFieldDefaults = {
  modelValue: 0,
  currency: "USD",
  currencies: undefined,
  label: "Amount",
  hint: undefined,
  error: undefined,
  max: undefined,
  quickAmounts: undefined,
  disabled: false,
  readonly: false,
  required: false,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3AmountFieldProps>;

export const amountFieldMetadata = {
  props: {
    modelValue: { required: false, type: "number", default: 0 },
    currency: { required: false, type: "string", default: "USD" },
    currencies: { required: false, type: "readonly string[]" },
    label: { required: false, type: "string", default: "Amount" },
    hint: { required: false, type: "string" },
    error: { required: false, type: "string" },
    max: { required: false, type: "number" },
    quickAmounts: { required: false, type: "readonly number[]" },
    disabled: { required: false, type: "boolean", default: false },
    readonly: { required: false, type: "boolean", default: false },
    required: { required: false, type: "boolean", default: false },
    loading: { required: false, type: "boolean", default: false },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: number"] },
    "update:currency": { payload: ["currency: string"] },
  },
  methods: {
    focus: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3AmountFieldProps, Record<never, never>, J3AmountFieldEvents, J3AmountFieldMethods>;

/** The live editor has already grouped the draft and limited its fractional digits. */
export function parseCleanAmount(str: string): number | null {
  const [whole, fraction = ""] = str.replaceAll(",", "").split(".");
  const cents = Number(whole + fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  // Near the safe integer limit two different cent amounts can share one number.
  const value = cents / 100;
  const [units, decimal = ""] = String(value).split(".");
  return Number(units + decimal.padEnd(2, "0")) === cents ? value : null;
}

/** A153: v1.38 mis-parses non-US paste silently; the kit rejects it. */
export function parseAmountPaste(text: string, symbols: readonly string[]): number | null {
  let digits = text.trim();
  const negative = /^[-−]/.test(digits);
  if (negative) digits = digits.slice(1).trimStart();
  const symbol = symbols.find(mark => mark && digits.startsWith(mark));
  if (symbol) digits = digits.slice(symbol.length).trimStart();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(digits)) return null;
  const value = parseCleanAmount(digits);
  if (value === null) return null;
  return negative ? 0 : value;
}

export type J3QuickActionTone = "in" | "out" | "neutral" | "warn";

export interface J3QuickActionItem {
  /** Stable identifier for the action. */
  id: string;
  /** Short verb shown below the circular icon. */
  label: string;
  /** Finance icon key (e.g. "add", "send", "exchange", "request", "transfer"). */
  icon?: string;
  /** Colour role of the circular finance icon ring and glyph. */
  tone?: J3QuickActionTone;
  /** Shorthand to highlight an action in the inflow tone. */
  primary?: boolean;
  /** Disables this action button independently of the group. */
  disabled?: boolean;
}

export const DEFAULT_QUICK_ACTIONS: readonly J3QuickActionItem[] = /* @__PURE__ */ Object.freeze([
  /* @__PURE__ */ Object.freeze({ id: "add", label: "Add", icon: "add", tone: "in" as const }),
  /* @__PURE__ */ Object.freeze({ id: "send", label: "Send", icon: "send", tone: "out" as const }),
  /* @__PURE__ */ Object.freeze({ id: "convert", label: "Convert", icon: "exchange", tone: "neutral" as const }),
  /* @__PURE__ */ Object.freeze({ id: "request", label: "Request", icon: "request", tone: "in" as const }),
]);

export interface J3QuickActionsProps {
  /** Actions with an id, label and icon; each can be disabled independently. */
  items?: readonly J3QuickActionItem[];
  /** Pins the action row to the bottom of narrow or coarse-pointer views above the safe area. */
  stickyMobile?: boolean;
  /** Disables every action button in the row at 38 % opacity. */
  disabled?: boolean;
  /** Accessible group name exposed on aria-label. */
  label?: string;
  selectable?: J3Selectable;
}

export interface J3QuickActionsEvents {
  /** Emitted with the activated action item. */
  select: [item: J3QuickActionItem];
}

export const quickActionsDefaults = {
  items: undefined,
  stickyMobile: false,
  disabled: false,
  label: "Quick actions",
  selectable: undefined,
} as const satisfies Partial<J3QuickActionsProps>;

export const quickActionsMetadata = {
  props: {
    items: { required: false, type: "readonly J3QuickActionItem[]" },
    stickyMobile: { required: false, type: "boolean", default: false },
    disabled: { required: false, type: "boolean", default: false },
    label: { required: false, type: "string", default: "Quick actions" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    select: { payload: ["item: J3QuickActionItem"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3QuickActionsProps, Record<never, never>, J3QuickActionsEvents>;
