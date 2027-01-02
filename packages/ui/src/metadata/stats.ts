import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { STATUS_STATES, type J3StatusState } from "./display.ts";
import type { J3MoneyKind } from "./money";

// J3Stat, J3StatList and J3DescriptionList: compact metric, grouped key-value stat list,
// and description list promoted from frozen v1.38 (layout.js:229, :231; finance.js:30, :855).

export type J3StatTone =
  | "normal"
  | "heading"
  | "ok"
  | "warn"
  | "danger"
  | "info"
  | "quiet"
  | J3StatusState;

export type J3StatResolvedTone = "normal" | "heading" | "ok" | "warn" | "danger" | "info" | "quiet";

export type J3StatChangeTone = "gain" | "loss" | "neutral";

export interface J3StatProps {
  /** Metric label shown above the value. */
  label?: string;
  /** Primary metric figure or text; finite numbers format with comma grouping or J3Money when currency is set. */
  value?: string | number;
  /** Short qualifier or delta below the value; leading +/↑/▲ tints gain, −/↓/▼/leading - tints loss. */
  detail?: string;
  /** Short change badge text shown in a tinted pill (for example "▲ 14.2 %" or "▼ 25.0 %"). */
  change?: string;
  /** Explicit semantic tone for the change badge; overrides arrow/sign detection when lower is better. */
  changeTone?: J3StatChangeTone;
  /** Quiet comparison label placed beside the change badge (for example "vs last period"). */
  comparison?: string;
  /** Smoothly roll numeric values when value changes (snaps immediately under reduced motion). */
  animate?: boolean;
  /** Semantic tone applied to the value when status is unset (warn -> warning, fail -> failed). */
  tone?: J3StatTone;
  /** J3Status state rendered in the label; propagates the status tone to the metric value. */
  status?: J3StatusState;
  /** ISO 4217 currency code; renders J3Money inside the value when value is a finite number. */
  currency?: string;
  /** Movement or category kind forwarded to J3Money when currency is set (defaults to "neutral"). */
  moneyKind?: J3MoneyKind;
  /** Draw a 1 px framed card around the stat (uses active border when error is set). */
  framed?: boolean;
  /** Error message shown with a warning glyph in place of the value (role="alert"). */
  error?: string;
  /** Render a two-line J3Skeleton placeholder in place of the value. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3StatSlots {
  default?(): unknown;
  footer?(): unknown;
}

export const statDefaults = {
  label: undefined,
  value: undefined,
  detail: undefined,
  change: undefined,
  changeTone: undefined,
  comparison: undefined,
  animate: false,
  tone: undefined,
  status: undefined,
  currency: undefined,
  moneyKind: undefined,
  framed: false,
  error: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3StatProps>;

const STAT_TONE_TYPE =
  '"normal" | "heading" | "ok" | "warn" | "danger" | "info" | "quiet" | "online" | "away" | "busy" | "offline" | "working" | "review" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "fail" | "down"';

const STAT_CHANGE_TONE_TYPE = '"gain" | "loss" | "neutral"';

const STAT_STATUS_TYPE =
  '"online" | "away" | "busy" | "offline" | "working" | "review" | "ok" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "info" | "warn" | "fail" | "down"';

const MONEY_KIND_TYPE =
  '"in" | "out" | "neutral" | "balance" | "total" | "own" | "bill" | "credit" | "fee" | "charge" | "loan" | "refund"';

export const statMetadata = {
  props: {
    label: { required: false, type: "string" },
    value: { required: false, type: "string | number" },
    detail: { required: false, type: "string" },
    change: { required: false, type: "string" },
    changeTone: { required: false, type: STAT_CHANGE_TONE_TYPE },
    comparison: { required: false, type: "string" },
    animate: { required: false, type: "boolean", default: statDefaults.animate },
    tone: { required: false, type: STAT_TONE_TYPE },
    status: { required: false, type: STAT_STATUS_TYPE },
    currency: { required: false, type: "string" },
    moneyKind: { required: false, type: MONEY_KIND_TYPE },
    framed: { required: false, type: "boolean", default: statDefaults.framed },
    error: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: statDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] }, footer: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3StatProps, J3StatSlots, Record<never, never>>;

const STAT_ALIASES: Readonly<Record<string, J3StatusState>> = {
  warn: "warning",
  fail: "failed",
};

const VALID_STAT_TONES: ReadonlySet<string> = new Set(["normal", "heading", "ok", "warn", "danger", "info", "quiet"]);

/** Normalizes v1.38 status shorthand (warn -> warning, fail -> failed). */
export function resolveStatStatus(status: J3StatusState | undefined): J3StatusState | undefined {
  if (!status) return undefined;
  return STAT_ALIASES[status] ?? status;
}

/** Resolves a J3Stat tone or J3Status state to its canonical v5 tone class suffix. */
export function resolveStatTone(tone: string | undefined, fallback: J3StatResolvedTone = "normal"): J3StatResolvedTone {
  if (!tone) return fallback;
  const mapped = STAT_ALIASES[tone] ?? tone;
  if (mapped === "down") return "danger";
  if (Object.hasOwn(STATUS_STATES, mapped)) {
    return STATUS_STATES[mapped as keyof typeof STATUS_STATES][2];
  }
  return VALID_STAT_TONES.has(mapped) ? (mapped as J3StatResolvedTone) : fallback;
}

/** Classifies a J3Stat detail qualifier as gain (+/↑/▲), loss (−/↓/▼/leading -), or neutral. */
export function resolveStatDetailKind(detail: string | undefined): "gain" | "loss" | null {
  if (!detail) return null;
  if (/[+↑▲]/.test(detail)) return "gain";
  if (/[−↓▼]|^-/.test(detail)) return "loss";
  return null;
}

/** Resolves the semantic tone of a J3Stat change badge (explicit tone overrides sign/arrow inference). */
export function resolveStatChangeTone(
  change: string | undefined,
  changeTone: J3StatChangeTone | undefined,
): J3StatChangeTone {
  if (changeTone === "gain" || changeTone === "loss" || changeTone === "neutral") return changeTone;
  return resolveStatDetailKind(change) ?? "neutral";
}

export interface ParsedStatNumeric {
  prefix: string;
  num: number;
  decimals: number;
  grouped: boolean;
  suffix: string;
}

/** Parses a plain number or formatted numeric string (such as "$48,250" or "96.4 %") for smooth rolling updates. */
export function parseStatNumeric(value: string | number | undefined): ParsedStatNumeric | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    const text = String(value);
    const dot = text.indexOf(".");
    return { prefix: "", num: value, decimals: dot >= 0 ? text.length - dot - 1 : 0, grouped: true, suffix: "" };
  }
  if (typeof value !== "string") return null;
  const match = value.match(/^([^0-9−-]*)([−-]?\d{1,3}(?:,\d{3})*(?:\.\d+)?|[−-]?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, rawNum, suffix] = match;
  const normalized = rawNum.replace(/,/g, "").replace("−", "-");
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  const dot = normalized.indexOf(".");
  return {
    prefix,
    num,
    decimals: dot >= 0 ? normalized.length - dot - 1 : 0,
    grouped: rawNum.includes(",") || Math.abs(num) >= 1000,
    suffix,
  };
}

/** Formats an interpolated rolling value preserving prefix, grouping, decimal places and suffix. */
export function formatStatNumeric(parsed: ParsedStatNumeric, current: number): string {
  const neg = current < 0;
  const fixed = Math.abs(current).toFixed(parsed.decimals);
  const [intPart, fracPart] = fixed.split(".");
  const groupedInt = parsed.grouped ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : intPart;
  const body = fracPart !== undefined ? `${groupedInt}.${fracPart}` : groupedInt;
  return `${parsed.prefix}${neg ? "−" : ""}${body}${parsed.suffix}`;
}

// --- J3StatList ---

export type J3StatListTone = "in" | "out" | "warn";

export interface J3StatListItem {
  label: string;
  value?: string | number;
  amount?: number;
  money?: boolean;
  currency?: string;
  kind?: J3MoneyKind;
  signed?: boolean;
  code?: boolean;
  group?: string;
  detail?: string;
  tone?: J3StatListTone;
}

export interface J3StatListProps {
  /** Key-value rows; consecutive items whose group changes receive an inset top divider (D-073). */
  items?: readonly J3StatListItem[];
  /** Optional card heading with a one-device-pixel title line (D-058). */
  title?: string;
  /** Render a three-line J3Skeleton inside the framed card. */
  loading?: boolean;
  /** Custom title for the centred finance empty state when items is empty. */
  empty?: string;
  selectable?: J3Selectable;
}

export const statListDefaults = {
  items: undefined,
  title: undefined,
  loading: false,
  empty: undefined,
  selectable: undefined,
} as const satisfies Partial<J3StatListProps>;

export const statListMetadata = {
  props: {
    items: { required: false, type: "readonly J3StatListItem[]" },
    title: { required: false, type: "string" },
    loading: { required: false, type: "boolean", default: statListDefaults.loading },
    empty: { required: false, type: "string" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3StatListProps, Record<never, never>, Record<never, never>>;

// --- J3DescriptionList ---

export interface J3DescriptionListItem {
  label?: string;
  title?: string;
  name?: string;
  /** Emphasise this row's label with a named colour and bold weight. */
  labelTone?: "violet" | "sky" | "link";
  value?: unknown;
  [key: string]: unknown;
}

export interface J3DescriptionListNormalizedItem extends J3DescriptionListItem {
  label: string;
  value: unknown;
}

export type J3DescriptionListItems =
  | readonly J3DescriptionListItem[]
  | Readonly<Record<string, unknown>>;

export interface J3DescriptionListProps {
  /** Array of { label, value, labelTone? } objects or a plain { Label: value } record. */
  items?: J3DescriptionListItems;
  /** Render a three-line J3Skeleton placeholder in place of the list. */
  loading?: boolean;
  selectable?: J3Selectable;
}

export interface J3DescriptionListSlots {
  value?(scope: { item: J3DescriptionListNormalizedItem }): unknown;
}

export const descriptionListDefaults = {
  items: undefined,
  loading: false,
  selectable: undefined,
} as const satisfies Partial<J3DescriptionListProps>;

export const descriptionListMetadata = {
  props: {
    items: { required: false, type: "readonly J3DescriptionListItem[] | Readonly<Record<string, unknown>>" },
    loading: { required: false, type: "boolean", default: descriptionListDefaults.loading },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    value: { props: ["item: J3DescriptionListNormalizedItem"] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3DescriptionListProps, J3DescriptionListSlots, Record<never, never>>;

/** Normalizes array or record items for J3DescriptionList (matching v1.38 layout.js:229). */
export function normalizeDescriptionItems(
  items: J3DescriptionListItems | undefined,
): J3DescriptionListNormalizedItem[] {
  if (!items) return [];
  if (Array.isArray(items)) {
    return items.map((entry) => {
      const record: J3DescriptionListItem =
        entry && typeof entry === "object" ? (entry as J3DescriptionListItem) : { value: entry };
      const label = String(record.label ?? record.title ?? record.name ?? "");
      return { ...record, label, value: record.value };
    });
  }
  return Object.entries(items).map(([label, value]) => ({ label, value }));
}
