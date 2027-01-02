<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  clampCoinSize, coinFontSize, CURRENCY_COIN_META, currencyCoinDefaults, DEFAULT_CURRENCY_COIN,
  type J3CurrencyCoinProps,
} from "../metadata/money";

export type { J3CurrencyCoinProps } from "../metadata/money";

const props = withDefaults(defineProps<J3CurrencyCoinProps>(), currencyCoinDefaults);
const selectable = useSelectable("chrome", () => props.selectable);

const diameter = computed(() => clampCoinSize(props.size));
const baseCode = computed(() => String(props.code || "USD").toUpperCase());
const quoteCode = computed(() => props.quote ? String(props.quote).toUpperCase() : "");

function coinSpec(code: string, isPair: boolean) {
  const meta = CURRENCY_COIN_META[code] ?? DEFAULT_CURRENCY_COIN;
  const label = meta === DEFAULT_CURRENCY_COIN || (props.showCode && !isPair) ? code.slice(0, 3) : (meta.coinSym ?? meta.sym);
  const fontSize = coinFontSize(diameter.value, label);
  return {
    label,
    variant: meta.variant,
    // Fixed-pixel sprite under text scaling per C3-04 slice ruling and A16.
    style: {
      width: `${diameter.value}px`,
      height: `${diameter.value}px`,
      fontSize: `${fontSize}px`,
    },
  };
}

const baseCoin = computed(() => coinSpec(baseCode.value, Boolean(quoteCode.value)));
const quoteCoin = computed(() => quoteCode.value ? coinSpec(quoteCode.value, true) : null);

const ariaLabel = computed(() => {
  if (quoteCode.value) return `${baseCode.value} to ${quoteCode.value} currency pair`;
  const meta = CURRENCY_COIN_META[baseCode.value] ?? DEFAULT_CURRENCY_COIN;
  return `${baseCode.value} (${meta.name})`;
});
</script>

<template>
  <span
    :class="['j3-currency-coin', { 'j3-currency-coin--pair': Boolean(quoteCoin) }]"
    role="img"
    :aria-label="ariaLabel"
    data-j3-cmp="J3CurrencyCoin"
    :data-j3-selectable="String(selectable)"
  >
    <span
      :class="['j3-currency-coin-mark', `j3-currency-coin-mark--${baseCoin.variant}`]"
      :style="baseCoin.style"
      aria-hidden="true"
    >{{ baseCoin.label }}</span>
    <span
      v-if="quoteCoin"
      :class="['j3-currency-coin-mark', `j3-currency-coin-mark--${quoteCoin.variant}`, 'j3-currency-coin-mark--quote']"
      :style="quoteCoin.style"
      aria-hidden="true"
    >{{ quoteCoin.label }}</span>
  </span>
</template>
