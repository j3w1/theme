<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, watch, type VNode } from "vue";
import { useJ3Config, useSelectable } from "../config";
import type { J3FxRateEvents, J3FxRateProps } from "../metadata/markets";
import { changePill, FLASH_HOLD_MS, freshnessLine, miniSparkline, numberText } from "../primitives/money";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3FxRate", inheritAttrs: false });

export type { J3FxRateEvents, J3FxRateProps, J3FxRateSlots } from "../metadata/markets";

function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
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
      return /^on[A-Z]/.test(key) && key !== "onRetry" && !key.includes(":");
  }
}

const props = withDefaults(defineProps<J3FxRateProps>(), {
  base: "USD",
  quote: "CNY",
  rate: undefined,
  bid: undefined,
  ask: undefined,
  changePct: undefined,
  sparkline: undefined,
  asOf: undefined,
  source: undefined,
  ageMinutes: undefined,
  stale: false,
  loading: false,
  empty: false,
  error: undefined,
  decimals: 4,
  selectable: undefined,
});

const emit = defineEmits<J3FxRateEvents>();
const attrs = useAttrs();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const baseCode = computed(() => String(props.base || "USD").toUpperCase());
const quoteCode = computed(() => String(props.quote || "CNY").toUpperCase());
const pairAttr = computed(() => `${baseCode.value}/${quoteCode.value}`);
const hasValidRate = computed(() => isValidRate(props.rate));
const resolvedDecimals = computed(() => {
  const raw = typeof props.decimals === "number" && Number.isFinite(props.decimals) ? props.decimals : 4;
  return Math.max(2, Math.min(6, Math.trunc(raw || 4)));
});
const isStale = computed(() =>
  Boolean(props.stale || (typeof props.ageMinutes === "number" && Number.isFinite(props.ageMinutes) && props.ageMinutes > 15)),
);
const finiteChangePct = computed(() =>
  typeof props.changePct === "number" && Number.isFinite(props.changePct) ? props.changePct : undefined,
);

const finiteSparkline = computed<readonly number[]>(() => {
  const raw = props.sparkline;
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (i in raw) {
      const value = raw[i];
      if (typeof value === "number" && Number.isFinite(value)) out.push(value);
    }
  }
  return out;
});

const flashDir = ref<"" | "up" | "down">("");
const liveMsg = ref("");
let flashTimer: ReturnType<typeof setTimeout> | undefined;

function clearFlash(): void {
  if (flashTimer !== undefined) {
    clearTimeout(flashTimer);
    flashTimer = undefined;
  }
}

function resetFlash(): void {
  clearFlash();
  flashDir.value = "";
}

function isReducedMotion(): boolean {
  if (config.value.motion === "reduce") return true;
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  return false;
}

const isQuoteAvailable = computed(() => !props.loading && !props.error && !props.empty && hasValidRate.value);
let lastValidRate: number | undefined = isQuoteAvailable.value ? props.rate : undefined;
let lastPair: string = pairAttr.value;

watch(
  [isQuoteAvailable, pairAttr, () => props.rate] as const,
  ([available, pair, next]) => {
    if (!available || !isValidRate(next)) {
      resetFlash();
      liveMsg.value = "";
      lastValidRate = undefined;
      lastPair = pair;
      return;
    }
    if (pair !== lastPair) {
      resetFlash();
      liveMsg.value = "";
      lastPair = pair;
      lastValidRate = next;
      return;
    }
    const prev = lastValidRate;
    lastValidRate = next;
    if (prev === undefined || next === prev) return;
    const up = next > prev;
    liveMsg.value = `${pair} ${up ? "up" : "down"} to ${numberText(next, resolvedDecimals.value)}`;
    if (isReducedMotion()) {
      resetFlash();
      return;
    }
    flashDir.value = up ? "up" : "down";
    clearFlash();
    flashTimer = setTimeout(() => {
      flashDir.value = "";
      flashTimer = undefined;
    }, FLASH_HOLD_MS);
  },
);

watch(isReducedMotion, (reduced) => {
  if (reduced) resetFlash();
});

onBeforeUnmount(() => {
  clearFlash();
});

const rateStr = computed(() => (hasValidRate.value ? numberText(props.rate!, resolvedDecimals.value) : "—"));
const rateParts = computed(() => {
  const text = rateStr.value;
  const dot = text.indexOf(".");
  return {
    main: dot >= 0 ? text.slice(0, dot) : text,
    fraction: dot >= 0 ? text.slice(dot) : "",
  };
});

const bidVal = computed(() => {
  if (typeof props.bid === "number" && Number.isFinite(props.bid)) return props.bid;
  if (!hasValidRate.value) return 0;
  const derived = props.rate! - 0.0012;
  return Number.isFinite(derived) ? derived : props.rate!;
});

const askVal = computed(() => {
  if (typeof props.ask === "number" && Number.isFinite(props.ask)) return props.ask;
  if (!hasValidRate.value) return 0;
  const derived = props.rate! + 0.0012;
  return Number.isFinite(derived) ? derived : props.rate!;
});

const bidStr = computed(() => numberText(bidVal.value, resolvedDecimals.value));
const askStr = computed(() => numberText(askVal.value, resolvedDecimals.value));
const spreadStr = computed(() => {
  const bp = (askVal.value - bidVal.value) * 10000;
  return Number.isFinite(bp) ? numberText(bp, 1) : "—";
});

const changeNode = computed(() =>
  finiteChangePct.value !== undefined ? changePill({ pct: finiteChangePct.value }) : null,
);

const sparkNode = computed(() => {
  if (finiteSparkline.value.length < 2) return null;
  const tone = finiteChangePct.value !== undefined ? (finiteChangePct.value >= 0 ? "in" : "out") : undefined;
  return miniSparkline(finiteSparkline.value, { width: 84, height: 26, tone });
});

const freshText = computed(() => freshnessLine(false, props.asOf, props.source));
const staleText = computed(() => ` ${["Stale", props.asOf && `as of ${props.asOf}`, props.source].filter(Boolean).join(" · ")}`);

// Read attrs at render time (never cached in computed) so dynamic root attributes forward cleanly
// while keeping internal component identity and state attributes authoritative.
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
  out["data-j3-cmp"] = "J3FxRate";
  out["data-j3-selectable"] = String(selectable.value);
  return out;
}

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    v-bind="getRootAttrs('j3-fx-rate j3-fx-rate--loading', { 'aria-busy': 'true' })"
  >
    <J3Skeleton :lines="3" avatar label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    v-bind="getRootAttrs('j3-fx-rate j3-fx-rate--error')"
  >
    <J3ErrorState
      title="Rate unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="empty || !hasValidRate"
    v-bind="getRootAttrs('j3-fx-rate j3-fx-rate--empty')"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No rate quoted</span>
      <small class="j3-fin-empty-cap">Select a pair to load live pricing.</small>
    </div>
  </section>
  <section
    v-else
    v-bind="getRootAttrs(
      [
        'j3-fx-rate',
        {
          'j3-fx-rate--stale': isStale,
          'j3-fx-rate--flash-up': flashDir === 'up',
          'j3-fx-rate--flash-down': flashDir === 'down',
        },
      ],
      { 'data-pair': pairAttr },
    )"
  >
    <div class="j3-fx-head">
      <div class="j3-fx-pair">
        <J3CurrencyCoin :code="baseCode" :quote="quoteCode" :size="24" :selectable="selectable" />
        <div class="j3-fx-pair-meta">
          <strong class="j3-fx-code">{{ baseCode }} / {{ quoteCode }}</strong>
          <span v-if="isStale || freshText" :class="['j3-fx-fresh', { 'j3-fx-fresh--stale': isStale }]">
            <template v-if="isStale">
              <span class="j3-fx-stale-glyph" aria-hidden="true">⚠</span>{{ staleText }}
            </template>
            <template v-else>{{ freshText }}</template>
          </span>
        </div>
      </div>
      <RenderNode v-if="changeNode" :node="changeNode" />
    </div>
    <div class="j3-fx-mid">
      <div class="j3-fx-quote" :aria-label="`${baseCode} to ${quoteCode} rate ${rateStr}`">
        <span class="j3-fx-main">{{ rateParts.main }}</span>
        <span v-if="rateParts.fraction" class="j3-fx-dec">{{ rateParts.fraction }}</span>
      </div>
      <RenderNode v-if="sparkNode" :node="sparkNode" />
    </div>
    <div class="j3-fx-spread">
      <span class="j3-fx-side"><small>Bid </small><strong>{{ bidStr }}</strong></span>
      <span class="j3-fx-sep" aria-hidden="true">·</span>
      <span class="j3-fx-side"><small>Ask </small><strong>{{ askStr }}</strong></span>
      <span class="j3-fx-spread-val">Spread {{ spreadStr }} bp</span>
    </div>
    <span class="j3-fx-sr" aria-live="polite" aria-atomic="true">{{ liveMsg }}</span>
  </section>
</template>
