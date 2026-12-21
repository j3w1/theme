<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  finiteAmount,
  normalizeFinanceCurrency,
  resolveAllocationColor,
  useMixedFinanceCurrencies,
  type J3AllocationSplitEvents,
  type J3AllocationSplitProps,
} from "../metadata/finance-planning";
import { navigation } from "../primitives/charts";
import { J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Table from "./J3Table.vue";

export type {
  J3AllocationSplitColorRole,
  J3AllocationSplitEvents,
  J3AllocationSplitItem,
  J3AllocationSplitProps,
} from "../metadata/finance-planning";

const props = withDefaults(defineProps<J3AllocationSplitProps>(), {
  title: "Allocation",
  currency: "USD",
  items: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3AllocationSplitEvents>();
const selectable = useSelectable("content", () => props.selectable);

const injectedPrivacy =
  inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ??
  inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();
const isPrivacyMasked = computed(() => {
  if (injectedPrivacy !== null) return Boolean(injectedPrivacy.value);
  return Boolean(sessionPrivacy.value);
});

const tableView = ref(false);
const hovered = ref(-1);
const listEl = ref<HTMLElement | null>(null);

const normalizedCurrency = computed(() => normalizeFinanceCurrency(props.currency));
const rows = computed(() => props.items ?? []);
const mixedCurrencies = useMixedFinanceCurrencies("J3AllocationSplit", normalizedCurrency, rows);
const amounts = computed(() => rows.value.map((item) => finiteAmount(item.amount)));
const total = computed(() =>
  amounts.value.reduce((sum, amount) => sum + amount, 0),
);
const magnitude = computed(() =>
  mixedCurrencies.value ? 0 : amounts.value.reduce((sum, amount) => sum + Math.abs(amount), 0),
);

const entries = computed(() => {
  const denom = magnitude.value;
  return rows.value.map((item, index) => {
    const amount = amounts.value[index]!;
    const pct = denom > 0 ? (Math.abs(amount) / denom) * 100 : 0;
    return {
      key: item.id ?? `${item.label}-${index}`,
      item,
      amount,
      pct,
      pctLabel: pct.toFixed(1),
      color: resolveAllocationColor(item.color, index),
      currency: normalizeFinanceCurrency(item.currency, normalizedCurrency.value),
    };
  });
});

const barAriaLabel = computed(
  () => `${props.title} breakdown across ${rows.value.length} items`,
);

const tableColumns = computed(() => [
  { key: "col0", label: "Category", numeric: false },
  { key: "col1", label: mixedCurrencies.value ? "Amount" : normalizedCurrency.value, numeric: !isPrivacyMasked.value && !mixedCurrencies.value },
  { key: "col2", label: "Share", numeric: false },
]);

const tableRows = computed(() =>
  entries.value.map((entry) => ({
    col0: entry.item.label,
    col1: isPrivacyMasked.value ? "••••" : mixedCurrencies.value ? `${numberText(entry.amount, 2)} ${entry.currency}` : entry.amount,
    col2: mixedCurrencies.value ? "—" : `${numberText(entry.pct, 1)}%`,
  })),
);

function onRowKeydown(event: KeyboardEvent, index: number): void {
  const host = listEl.value;
  if (!host) return;
  const buttons = host.querySelectorAll<HTMLButtonElement>("button.j3-allocation-split-row");
  navigation(event, index, buttons.length, (nextIndex) => {
    buttons[nextIndex]?.focus();
  });
}
</script>

<template>
  <section
    v-if="loading"
    class="j3-allocation-split j3-allocation-split--loading"
    aria-busy="true"
    data-j3-cmp="J3AllocationSplit"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="4" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-allocation-split j3-allocation-split--error"
    data-j3-cmp="J3AllocationSplit"
    :data-j3-selectable="String(selectable)"
  >
    <J3ErrorState
      title="Split unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="!rows.length || (!mixedCurrencies && magnitude === 0)"
    class="j3-allocation-split j3-allocation-split--empty"
    data-j3-cmp="J3AllocationSplit"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-allocation-split-head">
      <strong>{{ title }}</strong>
      <span class="j3-allocation-split-zero">0</span>
    </div>
    <div class="j3-empty-hairline" aria-hidden="true" />
    <small class="j3-allocation-split-cap">No allocation yet</small>
  </section>
  <section
    v-else
    class="j3-allocation-split"
    data-j3-cmp="J3AllocationSplit"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-plot">
      <div class="j3-plot-top">
        <strong class="j3-plot-title">{{ title }}</strong>
        <J3Button
          variant="tertiary"
          class="j3-plot-toggle"
          :selectable="false"
          :aria-pressed="tableView"
          @click="tableView = !tableView"
        >
          {{ tableView ? "View as chart" : "View as table" }}
        </J3Button>
      </div>
      <div v-if="mixedCurrencies" class="j3-allocation-split-head">
        <span role="img" aria-label="Mixed currencies">—</span>
      </div>
      <J3Table
        v-if="tableView"
        :label="title"
        :columns="tableColumns"
        :rows="tableRows"
        :selectable="selectable"
      />
      <div v-else class="j3-plot-body">
        <div v-if="!mixedCurrencies" class="j3-allocation-split-head">
          <J3Money
            :amount="total"
            :currency="normalizedCurrency"
            size="list"
            kind="balance"
            code
            :selectable="selectable"
          />
        </div>
        <div v-if="!mixedCurrencies" class="j3-allocation-split-bar" role="img" :aria-label="barAriaLabel">
          <span
            v-for="(entry, index) in entries"
            :key="entry.key"
            :class="['j3-allocation-split-seg', { 'j3-allocation-split-seg--dim': hovered >= 0 && hovered !== index }]"
            :style="{ width: `${entry.pct.toFixed(2)}%`, backgroundColor: entry.color }"
            @pointerenter="hovered = index"
            @pointerleave="hovered = -1"
            @click="emit('select', entry.item)"
          />
        </div>
        <div ref="listEl" class="j3-allocation-split-list" role="list">
          <div
            v-for="(entry, index) in entries"
            :key="entry.key"
            class="j3-allocation-split-item"
            role="listitem"
          >
            <button
              type="button"
              :class="['j3-allocation-split-row', { 'j3-allocation-split-row--hot': hovered === index }]"
              @pointerenter="hovered = index"
              @pointerleave="hovered = -1"
              @focus="hovered = index"
              @blur="hovered = -1"
              @keydown="onRowKeydown($event, index)"
              @click="emit('select', entry.item)"
            >
              <span
                class="j3-allocation-split-dot"
                :style="{ backgroundColor: entry.color }"
                aria-hidden="true"
              />
              <span class="j3-allocation-split-name">{{ entry.item.label }}</span>
              <span class="j3-allocation-split-pct">{{ mixedCurrencies ? "—" : `${entry.pctLabel}%` }}</span>
              <J3Money
                :amount="entry.amount"
                :currency="entry.currency"
                size="row"
                kind="neutral"
                :selectable="selectable"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
