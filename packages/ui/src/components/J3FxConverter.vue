<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, useId, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  DEFAULT_FX_FROM_CURRENCIES,
  DEFAULT_FX_RATES,
  DEFAULT_FX_TO_CURRENCIES,
  type J3FxConverterEvents,
  type J3FxConverterProps,
} from "../metadata/markets";
import { CURRENCY_COIN_META, DEFAULT_CURRENCY_COIN } from "../metadata/money";
import { currencyMarks, pasteFormat, pasteHint, readPastedAmount } from "../primitives/amount-paste";
import { finIcon, groupDraft, numberText, rememberEdit } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3Select from "./J3Select.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3FxConverter", inheritAttrs: false });

export type {
  J3FxConverterEvents,
  J3FxConverterProps,
  J3FxConverterSlots,
  J3FxConvertPayload,
} from "../metadata/markets";

// Consistent maximum supported monetary amount across initial props, edits, paste, and results
// (1e13 * 100 <= Number.MAX_SAFE_INTEGER so cent rounding stays exact).
const MAX_SUPPORTED_AMOUNT = 1e13;

type ParsedAmount =
  | { readonly kind: "empty" }
  | { readonly kind: "valid"; readonly value: number }
  | { readonly kind: "overflow" }
  | { readonly kind: "invalid" };

function safeRound2(value: number): number | null {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value > MAX_SUPPORTED_AMOUNT) return null;
  const scaled = value * 100;
  if (!Number.isFinite(scaled)) return null;
  const rounded = Math.round(scaled) / 100;
  if (!Number.isFinite(rounded) || rounded > MAX_SUPPORTED_AMOUNT) return null;
  return rounded;
}

function sanitizeAmountProp(value: unknown): ParsedAmount {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) {
    return { kind: "valid", value: 0 };
  }
  if (!Number.isFinite(value) || value > MAX_SUPPORTED_AMOUNT) {
    return { kind: "overflow" };
  }
  const rounded = safeRound2(value);
  if (rounded === null) return { kind: "overflow" };
  return { kind: "valid", value: rounded };
}

function parseDraft(str: string): ParsedAmount {
  const trimmed = String(str ?? "").trim();
  if (!trimmed) return { kind: "empty" };
  // Validate BEFORE stripping any characters: reject negative signs (-, −), plus signs,
  // scientific notation (e, E), letters, multiple dots, or commas after the decimal point.
  if (!/^[\d,]*(?:\.\d*)?$/.test(trimmed)) return { kind: "invalid" };
  if (trimmed.includes(",") && !/\d/.test(trimmed)) return { kind: "invalid" };
  const normalized = trimmed.replaceAll(",", "");
  if (!normalized || normalized === ".") return { kind: "empty" };
  const n = Number(normalized);
  if (!Number.isFinite(n) || n > MAX_SUPPORTED_AMOUNT) return { kind: "overflow" };
  if (n <= 0) return { kind: "valid", value: 0 };
  const rounded = safeRound2(n);
  if (rounded === null) return { kind: "overflow" };
  return { kind: "valid", value: rounded };
}

function normalizeCode(raw: unknown, fallback: string): string {
  const trimmed = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return trimmed || fallback;
}

function isSafeRootAttr(key: string): boolean {
  const lower = key.toLowerCase();
  switch (lower) {
    case "id":
    case "class":
    case "style":
    case "title":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
    case "role":
    case "tabindex":
      return true;
    default:
      if (lower.startsWith("data-")) {
        return (
          lower !== "data-j3-cmp" &&
          lower !== "data-j3-selectable" &&
          lower !== "data-pair" &&
          lower !== "data-state" &&
          lower !== "data-j3-state"
        );
      }
      if (lower.startsWith("aria-")) return true;
      return /^on[A-Z]/.test(key) && key !== "onRetry" && key !== "onConvert" && !key.includes(":");
  }
}

const props = withDefaults(defineProps<J3FxConverterProps>(), {
  amount: 10000,
  from: "USD",
  to: "CNY",
  rates: undefined,
  feePct: 0.25,
  asOf: "14:02",
  source: "Desk quote",
  ageMinutes: 3,
  stale: false,
  pasteLocale: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3FxConverterEvents>();
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);

const inputId = `j3-fxc-amt-${useId()}`;
const pasteErrorId = `${inputId}-error`;
const pasteInvalid = ref(false);
const pasteSource = computed(() => pasteFormat(props.pasteLocale));
const focused = ref(false);
const initialAmount = sanitizeAmountProp(props.amount);
const amt = ref<number>(initialAmount.kind === "valid" ? initialAmount.value : 0);
const amtOverflow = ref<boolean>(initialAmount.kind === "overflow");
const fromC = ref<string>(normalizeCode(props.from, "USD"));
const toC = ref<string>(normalizeCode(props.to, "CNY"));
const rawText = ref<string>(amt.value ? numberText(amt.value, 2) : "");
let pendingEcho: { readonly amount: number; readonly overflow: boolean; readonly token: number } | undefined;
let echoToken = 0;
let dirtyDraft = false;

function emitAmount(value: number, overflow = false): void {
  amt.value = value;
  const token = ++echoToken;
  pendingEcho = { amount: value, overflow, token };
  emit("update:amount", value);
  void nextTick(() => {
    if (pendingEcho?.token === token) {
      pendingEcho = undefined;
    }
  });
}

watch(
  () => props.amount,
  (next) => {
    const parsed = sanitizeAmountProp(next);
    const clean = parsed.kind === "valid" ? parsed.value : 0;
    const isOverflow = parsed.kind === "overflow";
    const echo = pendingEcho;
    const isEcho = !isOverflow && echo !== undefined && Object.is(clean, echo.amount);
    pendingEcho = undefined;
    pasteInvalid.value = false;
    amt.value = clean;
    amtOverflow.value = isOverflow || (isEcho && echo.overflow);
    if (!focused.value || !isEcho) {
      rawText.value = clean ? numberText(clean, 2) : "";
      dirtyDraft = false;
    }
  },
);

watch(
  () => props.from,
  (next) => {
    const code = normalizeCode(next, "");
    if (code) fromC.value = code;
  },
);

watch(
  () => props.to,
  (next) => {
    const code = normalizeCode(next, "");
    if (code) toC.value = code;
  },
);

const resolvedRates = computed<Readonly<Record<string, number>>>(() =>
  props.rates && typeof props.rates === "object" ? props.rates : DEFAULT_FX_RATES,
);

const safeFeePct = computed(() => {
  if (typeof props.feePct !== "number" || !Number.isFinite(props.feePct) || props.feePct <= 0) return 0;
  return Math.min(100, props.feePct);
});

const pairRate = computed<number | null>(() => {
  if (fromC.value === toC.value) return 1;
  const table = resolvedRates.value;
  const directKey = `${fromC.value}/${toC.value}`;
  const direct = Object.hasOwn(table, directKey) ? table[directKey] : undefined;
  if (typeof direct === "number" && Number.isFinite(direct) && direct > 0) return direct;
  const invKey = `${toC.value}/${fromC.value}`;
  const inv = Object.hasOwn(table, invKey) ? table[invKey] : undefined;
  if (typeof inv === "number" && Number.isFinite(inv) && inv > 0) {
    const inverted = 1 / inv;
    if (Number.isFinite(inverted) && inverted > 0) return inverted;
  }
  return null;
});

const fee = computed<number>(() => {
  if (amt.value <= 0) return 0;
  const raw = amt.value * (safeFeePct.value / 100);
  const rounded = safeRound2(raw);
  return rounded ?? 0;
});

const converted = computed<number | null>(() => {
  if (amtOverflow.value || pairRate.value === null) return null;
  if (amt.value <= 0) return 0;
  const net = Math.max(0, amt.value - fee.value);
  const raw = net * pairRate.value;
  if (!Number.isFinite(raw) || raw > MAX_SUPPORTED_AMOUNT) return null;
  return safeRound2(raw);
});

const hasValidResult = computed(() => pairRate.value !== null && converted.value !== null && !amtOverflow.value && !pasteInvalid.value);
const canConvert = computed(() => amt.value > 0 && hasValidResult.value);

const isStale = computed(() =>
  Boolean(props.stale || (typeof props.ageMinutes === "number" && Number.isFinite(props.ageMinutes) && props.ageMinutes > 15)),
);

const fromSymbol = computed(() => (CURRENCY_COIN_META[fromC.value] ?? DEFAULT_CURRENCY_COIN).sym);

const fromCurrencies = computed<readonly string[]>(() =>
  DEFAULT_FX_FROM_CURRENCIES.includes(fromC.value)
    ? DEFAULT_FX_FROM_CURRENCIES
    : [...DEFAULT_FX_FROM_CURRENCIES, fromC.value],
);

const toCurrencies = computed<readonly string[]>(() =>
  DEFAULT_FX_TO_CURRENCIES.includes(toC.value)
    ? DEFAULT_FX_TO_CURRENCIES
    : [...DEFAULT_FX_TO_CURRENCIES, toC.value],
);

const rateLineText = computed(() =>
  pairRate.value === null
    ? `1 ${fromC.value} = — ${toC.value}`
    : `1 ${fromC.value} = ${numberText(pairRate.value, 4)} ${toC.value}`,
);
const unavailableText = computed(() => {
  if (pasteInvalid.value) return pasteHint(pasteSource.value);
  return pairRate.value === null ? "Quote unavailable" : "Amount out of range";
});
const freshnessText = computed(() =>
  isStale.value ? `⚠ Stale · as of ${props.asOf}` : `As of ${props.asOf} · ${props.source}`,
);
const swapLabel = computed(() => `Swap ${fromC.value} and ${toC.value}`);
const exchangeIconNode = computed(() => finIcon("exchange", 24, "neutral"));

function getRootAttrs(baseClass: unknown, internal?: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (!isSafeRootAttr(k)) continue;
    const lower = k.toLowerCase();
    if (internal && Object.hasOwn(internal, lower)) continue;
    out[/^on[A-Z]/.test(k) ? k : lower] = v;
  }
  out.class = out.class ? [baseClass, out.class] : baseClass;
  if (internal) {
    for (const [k, v] of Object.entries(internal)) {
      out[k] = v;
    }
  }
  out["data-j3-cmp"] = "J3FxConverter";
  out["data-j3-selectable"] = String(selectable.value);
  return out;
}

function onBeforeInput(e: Event): void {
  rememberEdit(e);
}

function onInput(e: Event): void {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;
  dirtyDraft = true;
  pasteInvalid.value = false;
  const parsed = parseDraft(target.value);
  if (parsed.kind === "invalid") {
    rawText.value = target.value;
    amtOverflow.value = false;
    emitAmount(0);
    return;
  }
  if (parsed.kind === "overflow") {
    rawText.value = target.value;
    amtOverflow.value = true;
    emitAmount(0, true);
    return;
  }
  if (target.value !== target.value.trim()) {
    target.value = target.value.trim();
  }
  rawText.value = groupDraft(target, true);
  const grouped = parseDraft(rawText.value);
  const groupedOverflow = grouped.kind === "overflow";
  amtOverflow.value = groupedOverflow;
  emitAmount(grouped.kind === "valid" ? grouped.value : 0, groupedOverflow);
}

function onPaste(e: ClipboardEvent): void {
  const clip = e.clipboardData?.getData("text");
  if (clip == null) return;
  e.preventDefault();
  replaceAmount(clip);
}

const draggingOwnText = ref(false);

function onDrop(e: DragEvent): void {
  const text = e.dataTransfer?.getData("text");
  if (!text) return;
  e.preventDefault();
  // Part of the amount dropped back into the field must not become the whole amount.
  if (draggingOwnText.value) return;
  (e.currentTarget as HTMLInputElement).focus();
  replaceAmount(text);
}

// Pasted and dropped text replaces the whole amount or, when it is not an amount, changes nothing.
function replaceAmount(clip: string): void {
  const digits = readPastedAmount(clip, currencyMarks(fromC.value), pasteSource.value);
  const parsed = parseDraft(digits ?? "");
  pasteInvalid.value = parsed.kind === "empty" || parsed.kind === "invalid";
  if (pasteInvalid.value) return;
  dirtyDraft = false;
  if (parsed.kind === "valid") {
    amtOverflow.value = false;
    rawText.value = parsed.value ? numberText(parsed.value, 2) : "";
    emitAmount(parsed.value, false);
    return;
  }
  amtOverflow.value = true;
  rawText.value = "";
  emitAmount(0, true);
}

function onFocus(): void {
  focused.value = true;
  if (!amt.value && !dirtyDraft) rawText.value = "";
}

function onBlur(): void {
  focused.value = false;
  if (!dirtyDraft) {
    return;
  }
  dirtyDraft = false;
  const parsed = parseDraft(rawText.value);
  if (parsed.kind === "valid") {
    amtOverflow.value = false;
    rawText.value = parsed.value ? numberText(parsed.value, 2) : "";
    if (parsed.value !== amt.value) emitAmount(parsed.value, false);
  } else {
    const blurOverflow = parsed.kind === "overflow";
    amtOverflow.value = blurOverflow;
    rawText.value = "";
    if (amt.value !== 0) emitAmount(0, blurOverflow);
  }
}

function onSelectFrom(next: string | number | undefined): void {
  const code = normalizeCode(next, "");
  if (!code) return;
  fromC.value = code;
  emit("update:from", code);
}

function onSelectTo(next: string | number | undefined): void {
  const code = normalizeCode(next, "");
  if (!code) return;
  toC.value = code;
  emit("update:to", code);
}

function swap(): void {
  const prevFrom = fromC.value;
  fromC.value = toC.value;
  toC.value = prevFrom;
  emit("update:from", fromC.value);
  emit("update:to", toC.value);
}

function onConvert(): void {
  if (!canConvert.value || pairRate.value === null || converted.value === null) return;
  emit("convert", {
    amount: amt.value,
    from: fromC.value,
    to: toC.value,
    rate: pairRate.value,
    converted: converted.value,
    fee: fee.value,
  });
}

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    v-bind="getRootAttrs('j3-fx-converter j3-fx-converter--loading', { 'aria-busy': 'true' })"
  >
    <J3Skeleton :lines="4" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    v-bind="getRootAttrs('j3-fx-converter j3-fx-converter--error')"
  >
    <J3ErrorState
      title="Quote unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else
    v-bind="getRootAttrs(['j3-fx-converter', { 'j3-fx-converter--stale': isStale }])"
  >
    <div class="j3-fxc-row">
      <div class="j3-fxc-amt">
        <div class="j3-fxc-amt-top">
          <label class="j3-fxc-amt-label" :for="inputId">You send</label>
        </div>
        <div :class="['j3-fxc-amt-box', { 'j3-fxc-amt-box--focused': focused }]">
          <span class="j3-fxc-amt-sym" aria-hidden="true">{{ fromSymbol }}</span>
          <input
            :id="inputId"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="j3-fxc-amt-input"
            size="1"
            :value="rawText"
            placeholder="0.00"
            :aria-invalid="pasteInvalid ? 'true' : undefined"
            :aria-describedby="pasteInvalid ? pasteErrorId : undefined"
            @beforeinput="onBeforeInput"
            @input="onInput"
            @paste="onPaste"
            @dragstart="draggingOwnText = true"
            @dragend="draggingOwnText = false"
            @drop="onDrop"
            @focus="onFocus"
            @blur="onBlur"
          />
          <J3Select
            class="j3-fxc-amt-cur"
            label="Currency"
            :model-value="fromC"
            :options="fromCurrencies"
            :selectable="selectable"
            @update:model-value="onSelectFrom"
          />
        </div>
      </div>
    </div>
    <div class="j3-fxc-swap-bar">
      <J3Button
        variant="tertiary"
        class="j3-fxc-swap"
        :aria-label="swapLabel"
        :selectable="selectable"
        @click="swap"
      >
        <RenderNode :node="exchangeIconNode" />
      </J3Button>
      <div class="j3-fxc-rate-line">
        <strong>{{ rateLineText }}</strong>
        <span :class="['j3-fxc-fresh', { 'j3-fxc-fresh--stale': isStale }]">{{ freshnessText }}</span>
      </div>
    </div>
    <div class="j3-fxc-result">
      <div class="j3-fxc-result-head">
        <span>Recipient gets</span>
        <J3Select
          label="Target currency"
          class="j3-fxc-to-cur"
          :model-value="toC"
          :options="toCurrencies"
          :selectable="selectable"
          @update:model-value="onSelectTo"
        />
      </div>
      <div class="j3-fxc-result-val">
        <J3CurrencyCoin :code="toC" :size="24" :selectable="selectable" />
        <J3Money
          v-if="hasValidResult"
          :amount="converted!"
          :currency="toC"
          size="card"
          kind="in"
          code
          :selectable="selectable"
        />
        <span v-else :id="pasteErrorId" class="j3-fxc-unavailable" role="status">{{ unavailableText }}</span>
      </div>
    </div>
    <div class="j3-fxc-foot">
      <span class="j3-fxc-fee">
        Desk fee ({{ safeFeePct }}%):
        <J3Money :amount="fee" :currency="fromC" size="row" kind="fee" :selectable="selectable" />
      </span>
      <J3Button
        variant="primary"
        class="j3-fxc-submit"
        :disabled="!canConvert"
        :selectable="selectable"
        @click="onConvert"
      >
        {{ isStale ? "Refresh quote" : "Lock & convert" }}
      </J3Button>
    </div>
  </section>
</template>
