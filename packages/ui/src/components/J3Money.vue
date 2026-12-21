<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch, type Ref, type VNode } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { moneyDefaults, type J3MoneyProps, type J3MoneySize } from "../metadata/money";
import {
  changePill, FLASH_HOLD_MS, formatMoneyParts, J3_PRIVACY_KEY, miniSparkline, movement,
  usePrivacyMode,
} from "../primitives/money";

export type { J3MoneyChange, J3MoneyChangeDirection, J3MoneyKind, J3MoneyProps, J3MoneySize } from "../metadata/money";

const props = withDefaults(defineProps<J3MoneyProps>(), moneyDefaults);
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const injectedPrivacy = inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ?? inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();
const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});

const SIZES: ReadonlySet<string> = new Set<J3MoneySize>(["row", "list", "card", "hero"]);
const resolvedSize = computed<J3MoneySize>(() => SIZES.has(props.size) ? props.size : "list");
const isFiniteAmount = computed(() => typeof props.amount === "number" && Number.isFinite(props.amount));
const numericAmount = computed(() => (isFiniteAmount.value ? props.amount! : 0));
const currencyCode = computed(() => String(props.currency || "USD").toUpperCase());
const locale = computed(() => props.locale || config.value.locale || "en");

const isMasked = computed(() => {
  if (props.masked === true) return true;
  if (injectedPrivacy !== null) return Boolean(injectedPrivacy.value);
  if (props.masked === false) return false;
  return Boolean(sessionPrivacy.value);
});
const resolvedMovement = computed(() => movement(numericAmount.value, props.kind));
const parts = computed(() => formatMoneyParts(numericAmount.value, currencyCode.value, locale.value, resolvedMovement.value));

// When masked, replace clear digits with width-matched zeros so SSR HTML and DOM never leak amount digits while
// preserving tabular-nums layout width on long figures.
const displayParts = computed(() => {
  const p = parts.value;
  if (!isMasked.value) return p;
  return {
    sign: p.sign ? "+" : "",
    symbol: p.symbol,
    integer: p.integer.replace(/\d/g, "0"),
    fraction: p.fraction.replace(/\d/g, "0"),
  };
});

const flashDir = ref<"" | "up" | "down">("");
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

watch(() => props.amount, (next, prev) => {
  if (prev == null || next == null || !Number.isFinite(prev) || !Number.isFinite(next)) {
    resetFlash();
    return;
  }
  if (next === prev || props.disabled || isMasked.value || isReducedMotion()) {
    if (props.disabled || isMasked.value || isReducedMotion()) resetFlash();
    return;
  }
  flashDir.value = next > prev ? "up" : "down";
  clearFlash();
  flashTimer = setTimeout(() => {
    flashDir.value = "";
    flashTimer = undefined;
  }, FLASH_HOLD_MS);
});

watch([isMasked, () => props.disabled, isReducedMotion], ([maskedNow, disabledNow, reducedNow]) => {
  if (maskedNow || disabledNow || reducedNow) {
    resetFlash();
  }
});

onBeforeUnmount(() => {
  clearFlash();
});

const dataMoney = computed(() => {
  if (props.disabled) return "note";
  if (isMasked.value || parts.value.zero) return "neutral";
  return resolvedMovement.value;
});

const spokenText = computed(() => isMasked.value ? "masked amount" : parts.value.spoken);

const moneyClasses = computed(() => [
  "j3-money",
  `j3-money--${resolvedSize.value}`,
  {
    "j3-money--tint": props.tint,
    "j3-money--masked": isMasked.value,
    "j3-money--no-flash": !isFiniteAmount.value,
    "j3-money--flash-up": flashDir.value === "up",
    "j3-money--flash-down": flashDir.value === "down",
  },
]);

const heroChangeNode = computed(() =>
  props.change && !isMasked.value
    ? changePill({ ...props.change, currency: props.change.currency || currencyCode.value })
    : null,
);
const heroSparkNode = computed(() => {
  if (!props.sparkline?.length) return null;
  const finitePct = typeof props.change?.pct === "number" && Number.isFinite(props.change.pct)
    ? props.change.pct
    : undefined;
  return miniSparkline(props.sparkline, {
    width: 88,
    height: 26,
    tone: finitePct !== undefined ? (finitePct >= 0 ? "in" : "out") : undefined,
  });
});
const hasHeroMeta = computed(() => resolvedSize.value === "hero" && Boolean(heroChangeNode.value || heroSparkNode.value));

const moneyAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-money": dataMoney.value,
  "data-size": resolvedSize.value,
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));

const heroAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <span
    v-if="hasHeroMeta"
    class="j3-money-hero"
    data-j3-cmp="J3Money"
    :data-j3-selectable="String(selectable)"
    v-bind="heroAttrs"
  >
    <span
      :class="moneyClasses"
      v-bind="moneyAttrs"
      :aria-disabled="disabled || undefined"
    >
      <span :class="['j3-money-val', { 'j3-money-val--masked': isMasked }]">
        <span class="j3-money-sr">{{ spokenText }}</span>
        <span class="j3-money-num" dir="ltr" aria-hidden="true">
          <span v-if="displayParts.sign" class="j3-money-sign">{{ displayParts.sign }}</span>
          <span v-if="displayParts.symbol" class="j3-money-sym">{{ displayParts.symbol }}</span>
          <span class="j3-money-int">{{ displayParts.integer }}</span>
          <span v-if="displayParts.fraction" class="j3-money-dec">{{ displayParts.fraction }}</span>
        </span>
        <span v-if="isMasked" class="j3-money-mask" aria-hidden="true">••••</span>
      </span>
      <span v-if="code" class="j3-money-code">{{ currencyCode }}</span>
      <span v-else-if="note" class="j3-money-note">{{ note }}</span>
    </span>
    <span class="j3-money-hero-meta">
      <RenderNode v-if="heroChangeNode" :node="heroChangeNode" />
      <RenderNode v-if="heroSparkNode" :node="heroSparkNode" />
    </span>
  </span>
  <span
    v-else
    :class="moneyClasses"
    v-bind="moneyAttrs"
    :aria-disabled="disabled || undefined"
    data-j3-cmp="J3Money"
    :data-j3-selectable="String(selectable)"
  >
    <span :class="['j3-money-val', { 'j3-money-val--masked': isMasked }]">
      <span class="j3-money-sr">{{ spokenText }}</span>
      <span class="j3-money-num" dir="ltr" aria-hidden="true">
        <span v-if="displayParts.sign" class="j3-money-sign">{{ displayParts.sign }}</span>
        <span v-if="displayParts.symbol" class="j3-money-sym">{{ displayParts.symbol }}</span>
        <span class="j3-money-int">{{ displayParts.integer }}</span>
        <span v-if="displayParts.fraction" class="j3-money-dec">{{ displayParts.fraction }}</span>
      </span>
      <span v-if="isMasked" class="j3-money-mask" aria-hidden="true">••••</span>
    </span>
    <span v-if="code" class="j3-money-code">{{ currencyCode }}</span>
    <span v-else-if="note" class="j3-money-note">{{ note }}</span>
  </span>
</template>
