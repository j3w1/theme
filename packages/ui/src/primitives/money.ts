import { computed, getCurrentInstance, h, onMounted, ref, type InjectionKey, type Ref, type VNode } from "vue";
import J3Status from "../components/J3Status.vue";
import type { J3MoneyChange, J3MoneyChangeDirection } from "../metadata/money";
import { numberText } from "./number";

export { numberText };

// Shared finance helpers ported from frozen v1.38 money.js and numbers.js for J3Money and later C3 finance slices.

export const solSymbol = "S/";
export const FLASH_HOLD_MS = 600;

const CATEGORIES: ReadonlySet<string> = new Set(["bill", "credit", "fee", "charge", "loan", "refund"]);
const NEUTRAL_KINDS: ReadonlySet<string> = new Set(["neutral", "balance", "total", "own"]);

const CURRENCY_NAMES: Readonly<Record<string, string>> = {
  USD: "US dollars",
  CNY: "Chinese yuan",
  PEN: "Peruvian soles",
  EUR: "euros",
  GBP: "British pounds",
  JPY: "Japanese yen",
  HKD: "Hong Kong dollars",
  SGD: "Singapore dollars",
};

const currencyFormats = new Map<string, Intl.NumberFormat | null>();

/** Keep the insertion point next to the same digit as commas appear and disappear during live amount editing. */
export function groupDraft(input: HTMLInputElement, decimal = false): string {
  const old = input.value;
  let pos = input.selectionStart ?? old.length;
  if (input.dataset.erase === "back" && old[pos - 1] && input.dataset.before?.[pos] === ",") {
    input.value = old.slice(0, pos - 1) + old.slice(pos);
    pos--;
  }
  const raw = input.value.replaceAll(",", "").replace(/^-/, "−");
  if (!/^−?\d*(?:\.\d*)?$/.test(raw)) return input.value;
  const offset = input.value.slice(0, pos).replaceAll(",", "").length;
  const [intPart = "", fracPart] = raw.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (decimal && fracPart !== undefined ? `.${fracPart.slice(0, 2)}` : "");
  input.value = grouped;
  let i = 0;
  let n = 0;
  while (i < grouped.length && n < offset) {
    if (grouped[i++] !== ",") n++;
  }
  try {
    input.setSelectionRange(i, i);
  } catch {
    // Ignore selection errors on unsupported input types in non-DOM test shims.
  }
  return grouped;
}

/** Remember the pre-edit value and backspace direction so groupDraft skips over inserted thousands commas cleanly. */
export function rememberEdit(e: Event): void {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;
  const ie = e as InputEvent;
  target.dataset.before = target.value;
  target.dataset.erase = ie.inputType === "deleteContentBackward" && target.selectionStart === target.selectionEnd ? "back" : "";
}

export type J3MoneyRole = "in" | "out" | "neutral" | "note";

export function movement(amount: number, kind?: string, disabled = false): J3MoneyRole {
  if (disabled) return "note";
  if (!amount) return "neutral";
  if (kind === "in" || kind === "out") return kind;
  if (kind && (CATEGORIES.has(kind) || NEUTRAL_KINDS.has(kind))) return "neutral";
  return amount < 0 ? "out" : "in";
}

export function moneyFill(item?: { money?: string; direction?: string } | null): string | null {
  const k = item?.money || item?.direction;
  return k === "in"
    ? "var(--color-v5-money-in)"
    : k === "out"
      ? "var(--color-v5-money-out-fill)"
      : k && CATEGORIES.has(k)
        ? "var(--color-v5-money-label)"
        : null;
}

export interface MoneyParts {
  readonly sign: "" | "+" | "−";
  readonly symbol: string;
  readonly integer: string;
  readonly fraction: string;
  readonly spoken: string;
  readonly zero: boolean;
}

function getCurrencyFormat(code: string): Intl.NumberFormat | null {
  if (currencyFormats.has(code)) return currencyFormats.get(code) ?? null;
  let nf: Intl.NumberFormat | null = null;
  try {
    nf = new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" });
  } catch {
    nf = null;
  }
  currencyFormats.set(code, nf);
  return nf;
}

/**
 * Formats an amount into display parts following Rulebook §20:
 * comma thousands (never spaces), dot decimals, "S/" for PEN, true minus "−", sign before symbol.
 * The currency determines precision; every locale shares one display convention.
 */
export function formatMoneyParts(
  amount: number,
  currency = "USD",
  _locale = "en",
  kind: string = "neutral",
): MoneyParts {
  const safe = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const code = String(currency || "USD").toUpperCase();
  const nf = getCurrencyFormat(code);
  let symbol: string;
  let integer: string;
  let fraction: string;

  if (nf) {
    const parts = nf.formatToParts(Math.abs(safe));
    const get = (type: Intl.NumberFormatPartTypes) => parts.filter(p => p.type === type).map(p => p.value).join("");
    symbol = code === "PEN" ? solSymbol : get("currency");
    integer = parts.filter(p => p.type === "integer" || p.type === "group").map(p => p.value).join("");
    fraction = get("decimal") + get("fraction");
  } else {
    const formatted = numberText(Math.abs(safe), 2);
    const dot = formatted.indexOf(".");
    symbol = code === "PEN" ? solSymbol : `${code} `;
    integer = dot >= 0 ? formatted.slice(0, dot) : formatted;
    fraction = dot >= 0 ? formatted.slice(dot) : "";
  }

  const zero = !/[1-9]/.test(integer + fraction);
  const sign: "" | "+" | "−" = zero ? "" : kind === "in" ? "+" : kind === "out" || safe < 0 ? "−" : "";
  const spoken = `${sign === "+" ? "plus " : sign ? "minus " : ""}${integer}${fraction} ${CURRENCY_NAMES[code] || code}`;
  return { sign, symbol, integer, fraction, spoken, zero };
}

/** Solid rounded-corner triangle (0.62em wide, optically centred on the digits) or short flat dash. */
export function changeArrow(dir?: J3MoneyChangeDirection): VNode {
  const kind = dir === "in" || dir === "up" ? "in" : dir === "out" || dir === "down" ? "out" : "flat";
  const path = kind === "in"
    ? "M5.15 1.3Q6 0.1 6.85 1.3L11.1 8.15Q11.8 9.3 10.45 9.3L1.55 9.3Q0.2 9.3 0.9 8.15Z"
    : kind === "out"
      ? "M1.55 0.7L10.45 0.7Q11.8 0.7 11.1 1.85L6.85 8.7Q6 9.9 5.15 8.7L0.9 1.85Q0.2 0.7 1.55 0.7Z"
      : null;
  return h(
    "span",
    { class: ["j3-change-arrow", `j3-change-arrow--${kind}`], "aria-hidden": "true" },
    h(
      "svg",
      { viewBox: "0 0 12 10", focusable: "false", "aria-hidden": "true" },
      path
        ? h("path", { d: path, fill: "currentColor" })
        : h("rect", { x: 1.5, y: 4.1, width: 9, height: 1.8, rx: 0.9, fill: "currentColor" }),
    ),
  );
}

/** Change pill built on J3Status: one directional arrow and unsigned magnitudes (Rulebook §20). */
export function changePill({ pct, amount, currency = "USD", dir }: J3MoneyChange = {}): VNode | null {
  const safePct = typeof pct === "number" && Number.isFinite(pct) ? pct : undefined;
  const safeAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : undefined;
  if (safePct === undefined && safeAmount === undefined) return null;
  const delta = safePct || safeAmount || 0;
  const kind: "in" | "out" | "flat" = dir === "in" || dir === "up"
    ? "in"
    : dir === "out" || dir === "down"
      ? "out"
      : dir === "flat"
        ? "flat"
        : delta > 0
          ? "in"
          : delta < 0
            ? "out"
            : "flat";
  const percent = safePct === undefined ? "" : `${numberText(Math.abs(safePct), 2)}%`;
  const parts = safeAmount === undefined ? null : formatMoneyParts(Math.abs(safeAmount), currency);
  const text = parts
    ? `${parts.symbol}${parts.integer}${parts.fraction}${percent ? ` (${percent})` : ""}`
    : percent;
  const prefix = kind === "in" ? "Up " : kind === "out" ? "Down " : "Unchanged ";
  return h(
    J3Status,
    {
      class: ["j3-change-pill", `j3-change-pill--${kind}`],
      state: kind === "in" ? "ok" : kind === "out" ? "failed" : "idle",
    },
    {
      glyph: () => changeArrow(kind),
      default: () => [
        h("span", { class: "j3-money-sr" }, prefix),
        h("span", { class: "j3-change-pill-text" }, text),
      ],
    },
  );
}

export interface MiniSparklineOptions {
  width?: number;
  height?: number;
  tone?: "in" | "out";
}

/** Compact inline SVG sparkline with soft area fade on approved v5 money roles. */
export function miniSparkline(points: readonly number[] = [], { width = 76, height = 24, tone }: MiniSparklineOptions = {}): VNode | null {
  if (!Array.isArray(points)) return null;
  const finite = points.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (finite.length < 2) return null;
  let min = finite[0]!;
  let max = finite[0]!;
  for (let i = 1; i < finite.length; i++) {
    const v = finite[i]!;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const rawSpan = max - min;
  const normalize = (v: number): number => {
    if (max === min) return 0;
    if (Number.isFinite(rawSpan) && rawSpan > 0) return Math.max(0, Math.min(1, (v - min) / rawSpan));
    const halfMin = min / 2;
    const halfSpan = max / 2 - halfMin;
    if (Number.isFinite(halfSpan) && halfSpan > 0) return Math.max(0, Math.min(1, (v / 2 - halfMin) / halfSpan));
    return 0;
  };
  const pad = 2;
  const coords = finite.map((v, i) => [
    +(pad + (i / (finite.length - 1)) * (width - pad * 2)).toFixed(1),
    +(height - pad - normalize(v) * (height - pad * 2)).toFixed(1),
  ] as const);
  const line = `M${coords.map(c => c.join(" ")).join(" L")}`;
  const last = coords[coords.length - 1]!;
  const first = coords[0]!;
  const area = `${line} L${last[0]} ${height} L${first[0]} ${height} Z`;
  const up = tone ? tone === "in" : finite[finite.length - 1]! >= finite[0]!;
  const color = up ? "var(--color-v5-money-in)" : "var(--color-v5-money-out)";
  return h(
    "svg",
    {
      class: ["j3-mini-spark", up ? "j3-mini-spark--in" : "j3-mini-spark--out"],
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      "aria-hidden": "true",
    },
    [
      h("path", { d: area, fill: color, "fill-opacity": 0.14 }),
      h("path", { d: line, fill: "none", stroke: color, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      h("circle", { cx: last[0], cy: last[1], r: 2, fill: color }),
    ],
  );
}

const FIN_GLYPHS: Readonly<Record<string, string>> = {
  in: "M16 8l-8 8 M8 9v7h7",
  incoming: "M16 8l-8 8 M8 9v7h7",
  out: "M8 16l8-8 M9 8h7v7",
  outgoing: "M8 16l8-8 M9 8h7v7",
  transfer: "M6 9.5h12l-3-3 M18 14.5H6l3 3",
  exchange: "M6 9.5h12l-3-3 M18 14.5H6l3 3",
  convert: "M6 9.5h12l-3-3 M18 14.5H6l3 3",
  bill: "M7 4h7l4 4v12H7z M14 4v4h4 M10 12h5 M10 15.5h5",
  credit: "M12 4.5 19.5 12 12 19.5 4.5 12Z M9 12h6 M12 9v6",
  charge: "M12 5 5.5 18h13z M12 10v3.5 M12 15.5v.3",
  fee: "M12 5 5.5 18h13z M12 10v3.5 M12 15.5v.3",
  refund: "M9.5 8.5 6.5 11.5l3 3 M7 11.5h6.5a3.5 3.5 0 0 1 0 7H11",
  loan: "M5 10h14 M7 10v7 M12 10v7 M17 10v7 M4 18h16 M12 5l7 5H5z",
  add: "M12 6v12 M6 12h12",
  send: "M5 12h14 M13 6l6 6-6 6",
  request: "M19 12H5 M11 6l-6 6 6 6",
  wallet: "M5 7h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7z M14 13h5",
};

const FIN_TONE: Readonly<Record<string, "in" | "out" | "neutral">> = {
  in: "in",
  incoming: "in",
  add: "in",
  request: "in",
  out: "out",
  outgoing: "out",
  send: "out",
  charge: "out",
  fee: "out",
  transfer: "in",
  exchange: "neutral",
  convert: "neutral",
  bill: "neutral",
  credit: "neutral",
  refund: "neutral",
  loan: "neutral",
  wallet: "neutral",
};

/** Perfect circular finance/movement kind icon (24 or 32 px, 1 px ring at 60 %, faint tint, 1.5 px stroke glyph). */
export function finIcon(kind = "transfer", size = 32, tone?: "in" | "out" | "neutral" | "warn"): VNode {
  const d = FIN_GLYPHS[kind] ?? FIN_GLYPHS.transfer!;
  const role = tone ?? FIN_TONE[kind] ?? "neutral";
  const glyphSize = Math.round(size * 0.58);
  return h(
    "span",
    {
      class: ["j3-fin-icon", `j3-fin-icon--${role}`],
      style: { width: `${size}px`, height: `${size}px` },
      "aria-hidden": "true",
    },
    h(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: glyphSize,
        height: glyphSize,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 1.5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      h("path", { d }),
    ),
  );
}

/** Injection key for scoped privacy masking of J3Money descendants. */
export const J3_PRIVACY_KEY: InjectionKey<Ref<boolean>> = Symbol("j3-privacy");

const PRIVACY_STORAGE_KEY = "j3-privacy";

/** Minimal storage interface accepted by setPrivacyStorage. */
export interface J3PrivacyStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Storage object, lazy getter (safe in SSR and restricted frames), or null to disable storage. */
export type J3PrivacyStorageInput =
  | J3PrivacyStorage
  | (() => J3PrivacyStorage | null | undefined)
  | null;

let privacyStorage: J3PrivacyStorage | (() => J3PrivacyStorage | null | undefined) | null = null;

function resolvePrivacyStorage(): J3PrivacyStorage | null {
  if (!privacyStorage) return null;
  const storage = typeof privacyStorage === "function" ? privacyStorage() : privacyStorage;
  return storage ?? null;
}

function readStoredPrivacy(): { ok: true; raw: string | null } | { ok: false } {
  if (typeof window === "undefined" || !privacyStorage) return { ok: false };
  try {
    const storage = resolvePrivacyStorage();
    if (!storage) return { ok: false };
    const raw = storage.getItem(PRIVACY_STORAGE_KEY);
    lastObservedRaw = raw;
    return { ok: true, raw };
  } catch {
    // Ignore storage access errors in restricted frames or disabled storage.
    return { ok: false };
  }
}

function writeStoredPrivacy(masked: boolean): boolean {
  if (typeof window === "undefined" || !privacyStorage) return false;
  try {
    const storage = resolvePrivacyStorage();
    if (!storage) return false;
    const raw = masked ? "1" : "0";
    storage.setItem(PRIVACY_STORAGE_KEY, raw);
    lastObservedRaw = raw;
    return true;
  } catch {
    // Ignore storage access errors in restricted frames or disabled storage.
    return false;
  }
}

function applyPrivacyDocumentAttr(masked: boolean): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  if (masked) document.documentElement.dataset.j3Privacy = "1";
  else delete document.documentElement.dataset.j3Privacy;
}

// Allocate lazily so importing unrelated components from @j3w1/ui never retains Vue ref state.
let sessionPrivacyRef: Ref<boolean> | null = null;
let lastObservedRaw: string | null | undefined = undefined;
let hasExplicitChoice = false;
let storageWriteFallback = false;
let fallbackBaselineRaw: string | null | undefined = undefined;

function clearStorageWriteFallback(): void {
  storageWriteFallback = false;
  fallbackBaselineRaw = undefined;
}

function getSessionPrivacy(): Ref<boolean> {
  return (sessionPrivacyRef ??= ref(false));
}

export function syncPrivacyFromStorage(): void {
  if (typeof window === "undefined") return;
  const sessionPrivacy = getSessionPrivacy();
  const read = readStoredPrivacy();
  if (!read.ok) {
    if (hasExplicitChoice || storageWriteFallback) {
      applyPrivacyDocumentAttr(sessionPrivacy.value);
    } else if (typeof document !== "undefined" && document.documentElement?.dataset.j3Privacy === "1") {
      if (!sessionPrivacy.value) {
        sessionPrivacy.value = true;
      }
    }
    return;
  }
  if (storageWriteFallback) {
    if (fallbackBaselineRaw === undefined) {
      fallbackBaselineRaw = read.raw;
      applyPrivacyDocumentAttr(sessionPrivacy.value);
      return;
    }
    if (read.raw === fallbackBaselineRaw) {
      applyPrivacyDocumentAttr(sessionPrivacy.value);
      return;
    }
  }
  clearStorageWriteFallback();
  const stored = read.raw === "1";
  applyPrivacyDocumentAttr(stored);
  if (sessionPrivacy.value !== stored) {
    sessionPrivacy.value = stored;
  }
}

export function setPrivacyStorage(storage: J3PrivacyStorageInput): void {
  privacyStorage = storage ?? null;
  lastObservedRaw = undefined;
  clearStorageWriteFallback();
  if (privacyStorage && sessionPrivacyRef !== null) {
    syncPrivacyFromStorage();
  }
}

export function resetPrivacyMode(): void {
  lastObservedRaw = undefined;
  hasExplicitChoice = false;
  clearStorageWriteFallback();
  applyPrivacyDocumentAttr(false);
  if (sessionPrivacyRef) sessionPrivacyRef.value = false;
}

/** Freshness line of a quote. A part with no value is left out with its dot; with neither time nor source it is empty. */
export function freshnessLine(stale: boolean | undefined, asOf: string | undefined, source: string | undefined): string {
  const parts = stale ? ["⚠ Stale", asOf ? `as of ${asOf}` : source] : [asOf && `As of ${asOf}`, source];
  return parts.filter(Boolean).join(" · ");
}

export interface J3PrivacyMode {
  readonly masked: Readonly<Ref<boolean>>;
  readonly toggle: () => void;
  readonly set: (value: boolean) => void;
}

export function usePrivacyMode(): J3PrivacyMode {
  if (typeof window === "undefined") {
    const local = ref(false);
    const set = (value: boolean): void => {
      local.value = Boolean(value);
    };
    return {
      masked: local,
      toggle: () => set(!local.value),
      set,
    };
  }

  const sessionPrivacy = getSessionPrivacy();
  function set(value: boolean): void {
    const next = Boolean(value);
    hasExplicitChoice = true;
    if (writeStoredPrivacy(next)) {
      clearStorageWriteFallback();
    } else if (privacyStorage) {
      storageWriteFallback = true;
      const observed = readStoredPrivacy();
      fallbackBaselineRaw = observed.ok ? observed.raw : lastObservedRaw;
    }
    applyPrivacyDocumentAttr(next);
    sessionPrivacy.value = next;
  }

  const instance = getCurrentInstance();
  if (instance && !instance.isMounted) {
    const mounted = ref(false);
    onMounted(() => {
      syncPrivacyFromStorage();
      mounted.value = true;
    });
    const masked = computed(() => (mounted.value ? sessionPrivacy.value : false));
    const setMounted = (value: boolean): void => {
      set(value);
      mounted.value = true;
    };
    return {
      masked,
      toggle: () => setMounted(!masked.value),
      set: setMounted,
    };
  }

  syncPrivacyFromStorage();
  return {
    masked: sessionPrivacy,
    toggle: () => set(!sessionPrivacy.value),
    set,
  };
}
