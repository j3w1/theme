<script setup lang="ts">
import { computed, inject, onMounted, ref, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  finiteAmount,
  normalizeFinanceCurrency,
  resolveBudgetState,
  type J3BudgetProps,
  type J3BudgetVariant,
} from "../metadata/finance-planning";
import { bounded } from "../primitives/charts";
import { J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type { J3BudgetProps, J3BudgetVariant } from "../metadata/finance-planning";

const props = withDefaults(defineProps<J3BudgetProps>(), {
  label: "Monthly logistics budget",
  spent: 0,
  limit: 1000,
  currency: "USD",
  variant: "both",
  period: "Dec 2026 · day 14 of 31",
  pacePct: undefined,
  loading: false,
  selectable: undefined,
});

const selectable = useSelectable("content", () => props.selectable);

const injectedPrivacy =
  inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ??
  inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();
const isPrivacyMasked = computed(() => {
  if (injectedPrivacy !== null) return Boolean(injectedPrivacy.value);
  return Boolean(sessionPrivacy.value);
});
const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});
const privacyGuardAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));

const RING_RADIUS = 34;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

const safeLimit = computed(() => finiteAmount(props.limit));
const safeSpent = computed(() => finiteAmount(props.spent));
const normalizedCurrency = computed(() => normalizeFinanceCurrency(props.currency));
const resolvedVariant = computed<J3BudgetVariant>(() =>
  props.variant === "bar" || props.variant === "ring" || props.variant === "both"
    ? props.variant
    : "both",
);

const budgetState = computed(() =>
  resolveBudgetState(safeSpent.value, safeLimit.value, props.pacePct),
);
const dashOffset = computed(() =>
  (RING_CIRC * (1 - budgetState.value.clamped / 100)).toFixed(1),
);
const pctText = computed(() => `${numberText(Math.round(budgetState.value.pct))}%`);
const meterValueText = computed(
  () => `${pctText.value} used, ${budgetState.value.text}`,
);
const hasPace = computed(
  () => typeof props.pacePct === "number" && Number.isFinite(props.pacePct),
);
const paceLeft = computed(() =>
  hasPace.value ? `${bounded(props.pacePct!, 100, 0)}%` : "0%",
);
</script>

<template>
  <section
    v-if="loading"
    class="j3-budget j3-budget--loading"
    aria-busy="true"
    data-j3-cmp="J3Budget"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="safeLimit <= 0"
    class="j3-budget j3-budget--empty"
    data-j3-cmp="J3Budget"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No budget cap set</span>
      <small class="j3-fin-empty-cap">Set a monthly cap to track spending pace.</small>
    </div>
  </section>
  <section
    v-else
    :class="['j3-budget', `j3-budget--${resolvedVariant}`]"
    data-j3-cmp="J3Budget"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-budget-head">
      <div class="j3-budget-title">
        <strong>{{ label }}</strong>
        <small v-if="period">{{ period }}</small>
      </div>
      <J3Status
        :state="budgetState.st"
        :label="budgetState.text"
        :selectable="selectable"
      />
    </div>
    <div class="j3-budget-body">
      <div
        v-if="resolvedVariant === 'ring' || resolvedVariant === 'both'"
        class="j3-budget-ring-wrap"
      >
        <svg
          width="84"
          height="84"
          viewBox="0 0 84 84"
          class="j3-budget-ring"
          aria-hidden="true"
        >
          <circle
            class="j3-budget-ring-track"
            cx="42"
            cy="42"
            :r="RING_RADIUS"
            fill="none"
            stroke="var(--color-v5-track)"
            stroke-width="6"
          />
          <circle
            class="j3-budget-ring-fill"
            cx="42"
            cy="42"
            :r="RING_RADIUS"
            fill="none"
            :stroke="budgetState.color"
            stroke-width="6"
            stroke-linecap="round"
            :stroke-dasharray="RING_CIRC.toFixed(1)"
            :stroke-dashoffset="dashOffset"
            transform="rotate(-90 42 42)"
          />
        </svg>
        <span class="j3-budget-ring-pct">{{ pctText }}</span>
      </div>
      <div
        v-if="resolvedVariant === 'bar' || resolvedVariant === 'both'"
        class="j3-budget-bar-wrap"
      >
        <div
          class="j3-budget-bar-track"
          :class="{ 'j3-private-until-hydrated': !isPrivacyMasked }"
          v-bind="privacyGuardAttrs"
          role="meter"
          :aria-label="label"
          :aria-valuemin="0"
          :aria-valuemax="isPrivacyMasked ? 100 : safeLimit"
          :aria-valuenow="isPrivacyMasked ? Math.round(budgetState.clamped) : bounded(safeSpent, safeLimit, 0)"
          :aria-valuetext="meterValueText"
        >
          <i
            class="j3-budget-bar-fill"
            :style="{ width: `${budgetState.clamped.toFixed(1)}%`, backgroundColor: budgetState.color }"
          />
          <b
            v-if="hasPace"
            class="j3-budget-pace-mark"
            :style="{ left: paceLeft }"
          />
        </div>
        <div class="j3-budget-bar-meta">
          <span>
            <J3Money
              :amount="safeSpent"
              :currency="normalizedCurrency"
              size="row"
              kind="balance"
              :selectable="selectable"
            />
            of
            <J3Money
              :amount="safeLimit"
              :currency="normalizedCurrency"
              size="row"
              kind="neutral"
              code
              :selectable="selectable"
            />
          </span>
          <span class="j3-budget-rem">
            <template v-if="budgetState.remaining >= 0">
              <J3Money
                :amount="budgetState.remaining"
                :currency="normalizedCurrency"
                size="row"
                kind="in"
                :selectable="selectable"
              />
              left
            </template>
            <template v-else>
              <J3Money
                :amount="Math.abs(budgetState.remaining)"
                :currency="normalizedCurrency"
                size="row"
                kind="out"
                :selectable="selectable"
              />
              over
            </template>
          </span>
        </div>
      </div>
    </div>
  </section>
</template>
