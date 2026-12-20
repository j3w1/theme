<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch, type Ref, type VNode } from "vue";
import { useJ3Config, useSelectable } from "../config";
import { moneyDefaults, type J3MoneyProps, type J3MoneySize } from "../metadata/money";
import {
  changePill, FLASH_HOLD_MS, formatMoneyParts, J3_PRIVACY_KEY, miniSparkline, movement, syncPrivacyFromStorage,
  usePrivacyMode,
} from "../primitives/money";

export type { J3MoneyChange, J3MoneyChangeDirection, J3MoneyKind, J3MoneyProps, J3MoneySize } from "../metadata/money";

const props = withDefaults(defineProps<J3MoneyProps>(), moneyDefaults);
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const injectedPrivacy = inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ?? inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();

const flashDir = ref<"" | "up" | "down">("");
let flashTimer: ReturnType<typeof setTimeout> | undefined;

function clearFlash(): void {
  if (flashTimer !== undefined) {
    clearTimeout(flashTimer);
    flashTimer = undefined;
  }
}

function isReducedMotion(): boolean {
  if (config.value.motion === "reduce") return true;
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  return false;
}

watch(() => props.amount, (next, prev) => {
  if (prev == null || next == null || next === prev || props.disabled) return;
  if (isReducedMotion()) return;
  flashDir.value = next > prev ? "up" : "down";
  clearFlash();
  flashTimer = setTimeout(() => {
    flashDir.value = "";
    flashTimer = undefined;
  }, FLASH_HOLD_MS);
});

onMounted(() => {
  syncPrivacyFromStorage();
});

onBeforeUnmount(() => {
  clearFlash();
});

const SIZES: ReadonlySet<string> = new Set<J3MoneySize>(["row", "list", "card", "hero"]);
const resolvedSize = computed<J3MoneySize>(() => SIZES.has(props.size) ? props.size : "list");
const numericAmount = computed(() => props.amount || 0);
const currencyCode = computed(() => String(props.currency || "USD").toUpperCase());
const locale = computed(() => props.locale || config.value.locale || "en");

const isMasked = computed(() => Boolean(props.masked || (injectedPrivacy ? injectedPrivacy.value : sessionPrivacy.value)));
const resolvedMovement = computed(() => movement(numericAmount.value, props.kind));
const parts = computed(() => formatMoneyParts(numericAmount.value, currencyCode.value, locale.value, resolvedMovement.value));

const dataMoney = computed(() => {
  if (props.disabled) return "note";
  if (isMasked.value || parts.value.zero) return "neutral";
  return resolvedMovement.value;
});

const ariaLabel = computed(() => isMasked.value ? "masked amount" : parts.value.spoken);

const moneyClasses = computed(() => [
  "j3-money",
  `j3-money--${resolvedSize.value}`,
  {
    "j3-money--tint": props.tint,
    "j3-money--masked": isMasked.value,
    "j3-money--flash-up": flashDir.value === "up",
    "j3-money--flash-down": flashDir.value === "down",
  },
]);

const hasHeroMeta = computed(() => resolvedSize.value === "hero" && Boolean(props.change || props.sparkline?.length));
const heroChangeNode = computed(() =>
  props.change && !isMasked.value
    ? changePill({ ...props.change, currency: props.change.currency || currencyCode.value })
    : null,
);
const heroSparkNode = computed(() =>
  props.sparkline?.length
    ? miniSparkline(props.sparkline, {
      width: 88,
      height: 26,
      tone: props.change?.pct != null ? (props.change.pct >= 0 ? "in" : "out") : undefined,
    })
    : null,
);

const moneyAttrs = computed<Record<string, string>>(() => ({
  "data-money": dataMoney.value,
  "data-size": resolvedSize.value,
}));

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <span
    v-if="hasHeroMeta"
    class="j3-money-hero"
    data-j3-cmp="J3Money"
    :data-j3-selectable="String(selectable)"
  >
    <span
      :class="moneyClasses"
      v-bind="moneyAttrs"
      :aria-disabled="disabled || undefined"
      :aria-label="ariaLabel"
    >
      <span :class="['j3-money-val', { 'j3-money-val--masked': isMasked }]">
        <span class="j3-money-num" :aria-hidden="isMasked ? 'true' : undefined">
          <span v-if="parts.sign" class="j3-money-sign">{{ parts.sign }}</span>
          <span v-if="parts.symbol" class="j3-money-sym">{{ parts.symbol }}</span>
          <span class="j3-money-int">{{ parts.integer }}</span>
          <span v-if="parts.fraction" class="j3-money-dec">{{ parts.fraction }}</span>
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
    :aria-label="ariaLabel"
    data-j3-cmp="J3Money"
    :data-j3-selectable="String(selectable)"
  >
    <span :class="['j3-money-val', { 'j3-money-val--masked': isMasked }]">
      <span class="j3-money-num" :aria-hidden="isMasked ? 'true' : undefined">
        <span v-if="parts.sign" class="j3-money-sign">{{ parts.sign }}</span>
        <span v-if="parts.symbol" class="j3-money-sym">{{ parts.symbol }}</span>
        <span class="j3-money-int">{{ parts.integer }}</span>
        <span v-if="parts.fraction" class="j3-money-dec">{{ parts.fraction }}</span>
      </span>
      <span v-if="isMasked" class="j3-money-mask" aria-hidden="true">••••</span>
    </span>
    <span v-if="code" class="j3-money-code">{{ currencyCode }}</span>
    <span v-else-if="note" class="j3-money-note">{{ note }}</span>
  </span>
</template>
