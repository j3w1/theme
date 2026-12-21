<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type VNode } from "vue";
import { useJ3Config, useSelectable } from "../config";
import type { J3FxRateEvents, J3FxRateProps } from "../metadata/markets";
import { changePill, FLASH_HOLD_MS, miniSparkline, numberText } from "../primitives/money";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3FxRate" });

export type { J3FxRateEvents, J3FxRateProps, J3FxRateSelectPayload, J3FxRateSlots } from "../metadata/markets";

const props = withDefaults(defineProps<J3FxRateProps>(), {
  base: "USD",
  quote: "CNY",
  rate: 7.2485,
  bid: undefined,
  ask: undefined,
  changePct: undefined,
  sparkline: undefined,
  asOf: "14:02",
  source: "Interbank mid",
  ageMinutes: 2,
  stale: false,
  loading: false,
  empty: false,
  error: undefined,
  decimals: 4,
  selectable: undefined,
});

const emit = defineEmits<J3FxRateEvents>();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const baseCode = computed(() => String(props.base || "USD").toUpperCase());
const quoteCode = computed(() => String(props.quote || "CNY").toUpperCase());
const pairAttr = computed(() => `${baseCode.value}/${quoteCode.value}`);
const isFiniteRate = computed(() => typeof props.rate === "number" && Number.isFinite(props.rate));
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

watch(
  () => props.rate,
  (next, prev) => {
    if (prev == null || next == null || !Number.isFinite(prev) || !Number.isFinite(next)) {
      resetFlash();
      return;
    }
    if (next === prev) return;
    const up = next > prev;
    liveMsg.value = `${baseCode.value}/${quoteCode.value} ${up ? "up" : "down"} to ${numberText(next, resolvedDecimals.value)}`;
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

const rateStr = computed(() => (isFiniteRate.value ? numberText(props.rate!, resolvedDecimals.value) : "—"));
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
  if (!isFiniteRate.value) return 0;
  const derived = props.rate! - 0.0012;
  return Number.isFinite(derived) ? derived : props.rate!;
});

const askVal = computed(() => {
  if (typeof props.ask === "number" && Number.isFinite(props.ask)) return props.ask;
  if (!isFiniteRate.value) return 0;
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

const freshText = computed(() => `As of ${props.asOf} · ${props.source}`);
const staleText = computed(() => ` Stale · as of ${props.asOf} · ${props.source}`);

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    class="j3-fx-rate j3-fx-rate--loading"
    aria-busy="true"
    data-j3-cmp="J3FxRate"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" avatar label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-fx-rate j3-fx-rate--error"
    data-j3-cmp="J3FxRate"
    :data-j3-selectable="String(selectable)"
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
    v-else-if="empty || !isFiniteRate"
    class="j3-fx-rate j3-fx-rate--empty"
    data-j3-cmp="J3FxRate"
    :data-j3-selectable="String(selectable)"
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
    :class="[
      'j3-fx-rate',
      {
        'j3-fx-rate--stale': isStale,
        'j3-fx-rate--flash-up': flashDir === 'up',
        'j3-fx-rate--flash-down': flashDir === 'down',
      },
    ]"
    :data-pair="pairAttr"
    data-j3-cmp="J3FxRate"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fx-head">
      <div class="j3-fx-pair">
        <J3CurrencyCoin :code="baseCode" :quote="quoteCode" :size="24" :selectable="selectable" />
        <div class="j3-fx-pair-meta">
          <strong class="j3-fx-code">{{ baseCode }} / {{ quoteCode }}</strong>
          <span :class="['j3-fx-fresh', { 'j3-fx-fresh--stale': isStale }]">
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
