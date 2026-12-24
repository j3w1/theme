<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  finiteAmount,
  normalizeFinanceCurrency,
  useMixedFinanceCurrencies,
  type J3CashFlowEvents,
  type J3CashFlowPeriod,
  type J3CashFlowProps,
} from "../metadata/finance-planning";
import { navigation } from "../primitives/charts";
import { J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Table from "./J3Table.vue";

export type {
  J3CashFlowEvents,
  J3CashFlowPeriod,
  J3CashFlowProps,
} from "../metadata/finance-planning";

const props = withDefaults(defineProps<J3CashFlowProps>(), {
  title: "Cash flow",
  currency: "USD",
  periods: undefined,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3CashFlowEvents>();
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
const activeIdx = ref(-1);
const barsEl = ref<HTMLElement | null>(null);
const inspectEl = ref<HTMLElement | null>(null);
const isCoarse = ref(false);
const hydrated = ref(false);
const privacyGuardAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));

let coarseQuery: MediaQueryList | null = null;
function syncCoarse(): void {
  isCoarse.value = Boolean(coarseQuery?.matches);
}

onMounted(() => {
  hydrated.value = true;
  if (typeof matchMedia !== "function") return;
  coarseQuery = matchMedia("(pointer: coarse)");
  syncCoarse();
  coarseQuery.addEventListener?.("change", syncCoarse);
});

onBeforeUnmount(() => {
  coarseQuery?.removeEventListener?.("change", syncCoarse);
  coarseQuery = null;
});

const normalizedCurrency = computed(() => normalizeFinanceCurrency(props.currency));
const rows = computed(() => props.periods ?? []);
const mixedCurrencies = useMixedFinanceCurrencies("J3CashFlow", normalizedCurrency, rows);
const movements = computed(() => rows.value.map((period) => ({
  period,
  inVal: Math.abs(finiteAmount(period.in)),
  outVal: Math.abs(finiteAmount(period.out)),
  currency: normalizeFinanceCurrency(period.currency, normalizedCurrency.value),
})));

const totIn = computed(() => movements.value.reduce((sum, p) => sum + p.inVal, 0));
const totOut = computed(() => movements.value.reduce((sum, p) => sum + p.outVal, 0));
const net = computed(() => totIn.value - totOut.value);
const maxVal = computed(() =>
  mixedCurrencies.value ? 1 : Math.max(
    1,
    ...movements.value.flatMap(({ inVal, outVal }) => [inVal, outVal]),
  ),
);

const entries = computed(() =>
  movements.value.map(({ period, inVal, outVal, currency }, index) => {
    const hIn = mixedCurrencies.value ? 0 : Math.max(2, Math.round((inVal / maxVal.value) * 100));
    const hOut = mixedCurrencies.value ? 0 : Math.max(2, Math.round((outVal / maxVal.value) * 100));
    return {
      key: `${period.label}-${index}`,
      period,
      inVal,
      outVal,
      currency,
      hIn,
      hOut,
      ariaLabel: isPrivacyMasked.value
        ? `${period.label}: amounts hidden in privacy mode`
        : `${period.label}: in ${numberText(inVal)}, out ${numberText(outVal)} ${currency}`,
    };
  }),
);

const activeEntry = computed(() =>
  activeIdx.value >= 0 && activeIdx.value < entries.value.length
    ? entries.value[activeIdx.value] ?? null
    : null,
);

const railLabel = computed(() => `${props.title} by period`);

const tableColumns = computed(() => [
  { key: "col0", label: "Period", numeric: false },
  { key: "col1", label: "In", numeric: !isPrivacyMasked.value && !mixedCurrencies.value },
  { key: "col2", label: "Out", numeric: !isPrivacyMasked.value && !mixedCurrencies.value },
  { key: "col3", label: "Net", numeric: !isPrivacyMasked.value && !mixedCurrencies.value },
]);

function periodAmount(amount: number, currency: string): string | number {
  if (isPrivacyMasked.value) return "••••";
  return mixedCurrencies.value ? `${numberText(amount, 2)} ${currency}` : amount;
}

const tableRows = computed(() =>
  entries.value.map((entry) => ({
    col0: entry.period.label,
    col1: periodAmount(entry.inVal, entry.currency),
    col2: periodAmount(-entry.outVal, entry.currency),
    col3: periodAmount(entry.inVal - entry.outVal, entry.currency),
  })),
);

function onColKeydown(event: KeyboardEvent, index: number): void {
  const host = barsEl.value;
  if (!host) return;
  const buttons = host.querySelectorAll<HTMLButtonElement>("button.j3-cash-flow-col");
  navigation(event, index, buttons.length, (nextIndex) => {
    buttons[nextIndex]?.focus();
  });
}

// In a narrow card the readout's amounts scroll and take the focus, so it stays open while the focus is or goes there.
function closeInspect(event?: FocusEvent): void {
  const inspect = inspectEl.value;
  // Without a new target the focus may not have moved at all: another window or tab took it, or only the pointer left.
  const focus = event?.relatedTarget ?? (inspect?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
  if (focus instanceof Node && inspect?.contains(focus)) return;
  activeIdx.value = -1;
}

function selectPeriod(period: J3CashFlowPeriod, index: number): void {
  activeIdx.value = index;
  emit("select", period);
}
</script>

<template>
  <section
    v-if="loading"
    class="j3-cash-flow j3-cash-flow--loading"
    aria-busy="true"
    data-j3-cmp="J3CashFlow"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-cash-flow j3-cash-flow--error"
    data-j3-cmp="J3CashFlow"
    :data-j3-selectable="String(selectable)"
  >
    <J3ErrorState
      title="Cash flow unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="!rows.length"
    class="j3-cash-flow j3-cash-flow--empty"
    data-j3-cmp="J3CashFlow"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No cash flow recorded</span>
      <small class="j3-fin-empty-cap">Incoming and outgoing periods appear here.</small>
    </div>
  </section>
  <section
    v-else
    class="j3-cash-flow"
    data-j3-cmp="J3CashFlow"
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
      <div v-if="mixedCurrencies" class="j3-cash-flow-head">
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
        <div v-if="!mixedCurrencies" class="j3-cash-flow-head">
          <div class="j3-cash-flow-totals">
            <span class="j3-cash-flow-tot">
              <small>In </small>
              <J3Money
                :amount="totIn"
                :currency="normalizedCurrency"
                size="row"
                kind="in"
                signed
                :selectable="selectable"
              />
            </span>
            <span class="j3-cash-flow-tot">
              <small>Out </small>
              <J3Money
                :amount="totOut"
                :currency="normalizedCurrency"
                size="row"
                kind="out"
                signed
                :selectable="selectable"
              />
            </span>
            <span class="j3-cash-flow-tot">
              <small>Net </small>
              <J3Money
                :amount="net"
                :currency="normalizedCurrency"
                size="row"
                :kind="net >= 0 ? 'in' : 'out'"
                signed
                code
                :selectable="selectable"
              />
            </span>
          </div>
        </div>

        <J3ScrollArea
          v-if="isCoarse"
          class="j3-cash-flow-scroll"
          :label="railLabel"
          horizontal
          :selectable="selectable"
        >
          <div ref="barsEl" class="j3-cash-flow-bars" role="list" :aria-label="railLabel">
            <div
              v-for="(entry, index) in entries"
              :key="entry.key"
              class="j3-cash-flow-item"
              role="listitem"
            >
              <button
                type="button"
                class="j3-cash-flow-col"
                :class="{ 'j3-cash-flow-col--active': activeIdx === index, 'j3-private-until-hydrated': !isPrivacyMasked }"
                v-bind="privacyGuardAttrs"
                :aria-label="entry.ariaLabel"
                @pointerenter="activeIdx = index"
                @pointerleave="closeInspect()"
                @focus="activeIdx = index"
                @blur="closeInspect($event)"
                @keydown="onColKeydown($event, index)"
                @click="selectPeriod(entry.period, index)"
              >
                <span v-if="!mixedCurrencies" class="j3-cash-flow-pair" aria-hidden="true">
                  <span class="j3-cash-flow-track">
                    <i class="j3-cash-flow-bar j3-cash-flow-bar--in" :style="{ height: `${entry.hIn}%` }" />
                  </span>
                  <span class="j3-cash-flow-track">
                    <i class="j3-cash-flow-bar j3-cash-flow-bar--out" :style="{ height: `${entry.hOut}%` }" />
                  </span>
                </span>
                <span class="j3-cash-flow-label">{{ entry.period.label }}</span>
              </button>
            </div>
          </div>
        </J3ScrollArea>

        <div v-else ref="barsEl" class="j3-cash-flow-bars" role="list" :aria-label="railLabel">
          <div
            v-for="(entry, index) in entries"
            :key="entry.key"
            class="j3-cash-flow-item"
            role="listitem"
          >
            <button
              type="button"
              class="j3-cash-flow-col"
              :class="{ 'j3-cash-flow-col--active': activeIdx === index, 'j3-private-until-hydrated': !isPrivacyMasked }"
              v-bind="privacyGuardAttrs"
              :aria-label="entry.ariaLabel"
              @pointerenter="activeIdx = index"
              @pointerleave="closeInspect()"
              @focus="activeIdx = index"
              @blur="closeInspect($event)"
              @keydown="onColKeydown($event, index)"
              @click="selectPeriod(entry.period, index)"
            >
              <span v-if="!mixedCurrencies" class="j3-cash-flow-pair" aria-hidden="true">
                <span class="j3-cash-flow-track">
                  <i class="j3-cash-flow-bar j3-cash-flow-bar--in" :style="{ height: `${entry.hIn}%` }" />
                </span>
                <span class="j3-cash-flow-track">
                  <i class="j3-cash-flow-bar j3-cash-flow-bar--out" :style="{ height: `${entry.hOut}%` }" />
                </span>
              </span>
              <span class="j3-cash-flow-label">{{ entry.period.label }}</span>
            </button>
          </div>
        </div>

        <div v-if="activeEntry" ref="inspectEl" class="j3-cash-flow-inspect" role="status" @focusout="closeInspect($event)">
          <strong>{{ activeEntry.period.label }}</strong>
          <J3Money
            :amount="activeEntry.inVal"
            :currency="activeEntry.currency"
            size="row"
            kind="in"
            signed
            :selectable="selectable"
          />
          <J3Money
            :amount="activeEntry.outVal"
            :currency="activeEntry.currency"
            size="row"
            kind="out"
            signed
            :selectable="selectable"
          />
        </div>
      </div>
    </div>
  </section>
</template>
