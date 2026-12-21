<script setup lang="ts">
import { computed, ref, useId, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  DEFAULT_FX_FROM_CURRENCIES,
  DEFAULT_FX_RATES,
  DEFAULT_FX_TO_CURRENCIES,
  type J3FxConverterEvents,
  type J3FxConverterProps,
} from "../metadata/markets";
import { CURRENCY_COIN_META, DEFAULT_CURRENCY_COIN } from "../metadata/money";
import { finIcon, groupDraft, numberText, rememberEdit } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3Select from "./J3Select.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3FxConverter" });

export type {
  J3FxConverterEvents,
  J3FxConverterProps,
  J3FxConverterSlots,
  J3FxConvertPayload,
} from "../metadata/markets";

const MAX_EDITABLE_AMOUNT = 1e15;

function safeRound2(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const scaled = value * 100;
  if (!Number.isFinite(scaled)) return 0;
  return Math.round(scaled) / 100;
}

function sanitizeAmount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return safeRound2(value);
}

function parseClean(str: string): number {
  const cleaned = String(str || "")
    .replace(/−/g, "-")
    .replace(/[^\d.,-]/g, "")
    .replace(/,/g, "");
  const n = parseFloat(cleaned);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_EDITABLE_AMOUNT) return 0;
  return safeRound2(n);
}

function normalizeCode(raw: unknown, fallback: string): string {
  const trimmed = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return trimmed || fallback;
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
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3FxConverterEvents>();
const selectable = useSelectable("content", () => props.selectable);

const inputId = `j3-fxc-amt-${useId()}`;
const focused = ref(false);
const amt = ref<number>(sanitizeAmount(props.amount));
const fromC = ref<string>(normalizeCode(props.from, "USD"));
const toC = ref<string>(normalizeCode(props.to, "CNY"));
const rawText = ref<string>(amt.value ? numberText(amt.value, 2) : "");

watch(
  () => props.amount,
  (next) => {
    const clean = sanitizeAmount(next);
    amt.value = clean;
    if (!focused.value) {
      rawText.value = clean ? numberText(clean, 2) : "";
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

const pairRate = computed(() => {
  if (fromC.value === toC.value) return 1;
  const table = resolvedRates.value;
  const direct = table[`${fromC.value}/${toC.value}`];
  if (typeof direct === "number" && Number.isFinite(direct) && direct > 0) return direct;
  const inv = table[`${toC.value}/${fromC.value}`];
  if (typeof inv === "number" && Number.isFinite(inv) && inv > 0) {
    const inverted = 1 / inv;
    if (Number.isFinite(inverted) && inverted > 0) return inverted;
  }
  return 1;
});

const fee = computed(() => {
  const raw = amt.value * (safeFeePct.value / 100);
  return Number.isFinite(raw) ? safeRound2(raw) : 0;
});

const converted = computed(() => {
  const net = Math.max(0, amt.value - fee.value);
  const raw = net * pairRate.value;
  return Number.isFinite(raw) ? safeRound2(raw) : 0;
});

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

const rateLineText = computed(() => `1 ${fromC.value} = ${numberText(pairRate.value, 4)} ${toC.value}`);
const freshnessText = computed(() =>
  isStale.value ? `⚠ Stale · as of ${props.asOf}` : `As of ${props.asOf} · ${props.source}`,
);
const swapLabel = computed(() => `Swap ${fromC.value} and ${toC.value}`);
const exchangeIconNode = computed(() => finIcon("exchange", 24, "neutral"));

function onBeforeInput(e: Event): void {
  rememberEdit(e);
}

function onInput(e: Event): void {
  const target = e.target as HTMLInputElement | null;
  if (!target) return;
  if (/[^\d.,]|\..*\./.test(target.value)) {
    target.value = target.value.replace(/[^\d.,]/g, "").replace(/(\..*)\./, "$1");
  }
  rawText.value = groupDraft(target, true);
  const parsed = parseClean(rawText.value);
  amt.value = parsed;
  emit("update:amount", parsed);
}

function onPaste(e: ClipboardEvent): void {
  const clip = e.clipboardData?.getData("text");
  if (clip == null) return;
  e.preventDefault();
  const parsed = parseClean(clip);
  amt.value = parsed;
  rawText.value = parsed ? numberText(parsed, 2) : "";
  emit("update:amount", parsed);
}

function onFocus(): void {
  focused.value = true;
  if (!amt.value) rawText.value = "";
}

function onBlur(): void {
  focused.value = false;
  const parsed = parseClean(rawText.value);
  amt.value = parsed;
  rawText.value = parsed ? numberText(parsed, 2) : "";
  emit("update:amount", parsed);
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
  if (amt.value <= 0) return;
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
    class="j3-fx-converter j3-fx-converter--loading"
    aria-busy="true"
    data-j3-cmp="J3FxConverter"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="4" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-fx-converter j3-fx-converter--error"
    data-j3-cmp="J3FxConverter"
    :data-j3-selectable="String(selectable)"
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
    :class="['j3-fx-converter', { 'j3-fx-converter--stale': isStale }]"
    data-j3-cmp="J3FxConverter"
    :data-j3-selectable="String(selectable)"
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
            @beforeinput="onBeforeInput"
            @input="onInput"
            @paste="onPaste"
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
        <J3Money :amount="converted" :currency="toC" size="card" kind="in" code :selectable="selectable" />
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
        :disabled="amt <= 0"
        :selectable="selectable"
        @click="onConvert"
      >
        {{ isStale ? "Refresh quote" : "Lock & convert" }}
      </J3Button>
    </div>
  </section>
</template>
