<script setup lang="ts">
import { computed, inject, isReadonly, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  balanceHeroDefaults,
  type J3BalanceHeroEvents,
  type J3BalanceHeroProps,
  type J3BalanceHeroSlots,
} from "../metadata/balance-hero";
import { formatMoneyParts, J3_PRIVACY_KEY, movement, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3PageHeader from "./J3PageHeader.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type { J3BalanceHeroEvents, J3BalanceHeroProps, J3BalanceHeroSlots } from "../metadata/balance-hero";

const props = withDefaults(defineProps<J3BalanceHeroProps>(), balanceHeroDefaults);
const emit = defineEmits<J3BalanceHeroEvents>();
const slots = defineSlots<J3BalanceHeroSlots>();
const selectable = useSelectable("content", () => props.selectable);
const scope = inject(J3_PRIVACY_KEY, null) ?? inject<Ref<boolean> | null>("j3-privacy", null);
const session = usePrivacyMode();
const masked = scope ?? session.masked;

const hasApprox = computed(
  () => typeof props.approxAmount === "number" && Number.isFinite(props.approxAmount) && Boolean(props.approxCurrency),
);
const freshnessText = computed(() => {
  if (!props.asOf) return "";
  return props.stale ? `⚠ Stale · as of ${props.asOf}` : `As of ${props.asOf}`;
});

// Analyst A200: the CSS shrinks the headline amount to fit from its character count, with no script measuring. Hack's
// advance is 0.60205em, the hero tracking is -0.02em of the full size, and decimals are drawn at 0.72em. A masked amount
// keeps its digit count, so it keeps its size.
const amountFit = computed(() => {
  const amount = props.amount ?? 0;
  const { sign, symbol, integer, fraction } = formatMoneyParts(amount, props.currency, undefined, movement(amount, "balance"));
  const full = [...(sign + symbol + integer)].length;
  const chars = full + fraction.length;
  return {
    "--_j3-amount-chars": String(chars),
    "--_j3-amount-em": (0.60205 * (full + 0.72 * fraction.length) - 0.02 * chars).toFixed(4),
  };
});

function onTogglePrivacy(): void {
  if (scope) scope.value = !scope.value;
  else session.toggle();
  emit("privacy", masked.value);
}
</script>

<template>
  <section
    v-if="loading"
    class="j3-balance-hero j3-balance-hero--loading"
    aria-busy="true"
    data-j3-cmp="J3BalanceHero"
    :data-j3-selectable="String(selectable)"
  >
    <J3PageHeader v-if="label" :title="label" :level="2" :selectable="selectable" />
    <J3Skeleton :lines="2" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-balance-hero j3-balance-hero--error"
    data-j3-cmp="J3BalanceHero"
    :data-j3-selectable="String(selectable)"
  >
    <J3PageHeader v-if="label" :title="label" :level="2" :selectable="selectable" />
    <J3ErrorState
      title="Balance unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="empty"
    class="j3-balance-hero j3-balance-hero--empty"
    data-j3-cmp="J3BalanceHero"
    :data-j3-selectable="String(selectable)"
  >
    <J3PageHeader v-if="label" :title="label" :level="2" :selectable="selectable" />
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No balance yet</span>
      <small class="j3-fin-empty-cap">Add funds or link a settlement account.</small>
    </div>
  </section>
  <section
    v-else
    :class="['j3-balance-hero', { 'j3-balance-hero--masked': masked, 'j3-balance-hero--stale': stale }]"
    data-j3-cmp="J3BalanceHero"
    :data-j3-selectable="String(selectable)"
  >
    <J3PageHeader :title="label" :level="2" :selectable="selectable">
      <template #actions>
        <span v-if="freshnessText" :class="['j3-balance-hero-fresh', { 'j3-balance-hero-fresh--stale': stale }]">
          {{ freshnessText }}
        </span>
        <J3Button
          type="button"
          variant="tertiary"
          class="j3-balance-hero-eye"
          :icon="masked ? 'eye-off' : 'eye'"
          :aria-label="masked ? 'Show amounts' : 'Hide amounts'"
          :disabled="isReadonly(scope)"
          :aria-pressed="String(masked)"
          :selectable="selectable"
          @click="onTogglePrivacy"
        />
      </template>
    </J3PageHeader>
    <div class="j3-balance-hero-main" :style="amountFit">
      <J3Money
        :amount="amount"
        :currency="currency"
        size="hero"
        kind="balance"
        code
        :change="change"
        :sparkline="sparkline"
        :selectable="selectable"
      />
    </div>
    <div v-if="hasApprox" class="j3-balance-hero-approx">
      <span aria-hidden="true">≈</span>
      <J3Money
        :amount="approxAmount"
        :currency="approxCurrency"
        size="row"
        kind="neutral"
        code
        :selectable="selectable"
      />
    </div>
    <footer v-if="slots.actions" class="j3-balance-hero-footer">
      <slot name="actions" />
    </footer>
  </section>
</template>
