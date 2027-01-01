<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  finiteAmount,
  normalizeFinanceCurrency,
  resolvePnLCellPaint,
  useMixedFinanceCurrencies,
  type J3PnLCalendarEvents,
  type J3PnLCalendarProps,
  type J3PnLDay,
} from "../metadata/finance-planning";
import { bounded, navigation, useDrag } from "../primitives/charts";
import { J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Table from "../primitives/TableCore.vue";

export type {
  J3PnLCalendarEvents,
  J3PnLCalendarProps,
  J3PnLDay,
} from "../metadata/finance-planning";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const props = withDefaults(defineProps<J3PnLCalendarProps>(), {
  month: undefined,
  currency: "USD",
  days: undefined,
  startOffset: 0,
  loading: false,
  selectable: undefined,
});

const emit = defineEmits<J3PnLCalendarEvents>();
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
const pickedDay = ref<number | null>(null);
const drag = useDrag();
const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});
const privacyGuardAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));

const normalizedCurrency = computed(() => normalizeFinanceCurrency(props.currency));
const entryCurrency = (entry: J3PnLDay) => normalizeFinanceCurrency(entry.currency, normalizedCurrency.value);
// Entries for the same day add up per currency, so a day holds one total for each currency it has.
const rows = computed(() => {
  const byDay = new Map<number, J3PnLDay[]>();
  for (const entry of props.days ?? []) {
    if (!Number.isInteger(entry.day) || entry.day < 1 || entry.day > 31) continue;
    const totals = byDay.get(entry.day) ?? [];
    const at = totals.findIndex((total) => entryCurrency(total) === entryCurrency(entry));
    const total = totals[at];
    if (total) {
      // 15 significant digits drop floating-point noise: 100.1 + 200.2 is 300.3, not 300.29999999999995.
      const sum = Number((finiteAmount(total.amount) + finiteAmount(entry.amount)).toPrecision(15));
      totals[at] = { ...total, amount: sum };
    } else totals.push(entry);
    byDay.set(entry.day, totals);
  }
  return [...byDay].sort(([a], [b]) => a - b).map(([day, totals]) => ({ day, totals }));
});
const dayTotals = computed(() => rows.value.flatMap((row) => row.totals));
const picked = computed(() => rows.value.find((row) => row.day === pickedDay.value));
const mixedCurrencies = useMixedFinanceCurrencies("J3PnLCalendar", normalizedCurrency, dayTotals);
watch(() => props.month, () => {
  drag.cancel();
  pickedDay.value = null;
  activeIdx.value = -1;
});
watch(rows, () => {
  drag.cancel();
  if (!picked.value) pickedDay.value = null;
  activeIdx.value = Math.min(activeIdx.value, rows.value.length - 1);
});
const plotTitle = computed(() => mixedCurrencies.value ? "Daily result" : `Daily result · ${normalizedCurrency.value}`);
const safeOffset = computed(() => {
  const n = Math.trunc(finiteAmount(props.startOffset));
  return ((n % 7) + 7) % 7;
});

const net = computed(() => dayTotals.value.reduce((sum, d) => sum + finiteAmount(d.amount), 0));
const peak = computed(() =>
  Math.max(1, ...dayTotals.value.map((d) => Math.abs(finiteAmount(d.amount)))),
);

const cells = computed(() =>
  rows.value.map(({ day, totals }, index) => {
    const amounts = totals.map((total) => ({ amount: finiteAmount(total.amount), currency: entryCurrency(total) }));
    const { amount, currency } = amounts[0]!;
    const paint = mixedCurrencies.value ? resolvePnLCellPaint(0, 1) : resolvePnLCellPaint(amount, peak.value);
    const dateLabel = props.month ? `${props.month} · ${day}` : String(day);
    return {
      index,
      day,
      amounts,
      dateLabel,
      kind: paint.kind,
      contrast: (paint.kind === "in" ? (paint.level > 38 ? "high" : paint.level > 32 ? "bright" : undefined) : undefined) as "bright" | "high" | undefined,
      levelStyle: paint.level > 0 ? { "--_j3-pnl-level": `${paint.level}%` } : undefined,
      // One cell has room for one amount, so a day with several currencies shows the mixed mark, as the month net does.
      shortValue: amounts.length > 1 ? "—" : amount ? `${amount > 0 ? "+" : ""}${numberText(amount)}${mixedCurrencies.value ? ` ${currency}` : ""}` : "",
    };
  }),
);

const calendarSlots = computed(() => {
  const byDay = new Map(cells.value.map((cell) => [cell.day, cell]));
  const lastDay = rows.value.at(-1)?.day ?? 0;
  return Array.from({ length: safeOffset.value + lastDay }, (_, index) =>
    byDay.get(index - safeOffset.value + 1),
  );
});

const clampedIndex = computed(() =>
  rows.value.length ? bounded(activeIdx.value, rows.value.length - 1, 0) : 0,
);

function describeIndex(index: number): string {
  const cell = cells.value[index];
  if (!cell) return "";
  const val = isPrivacyMasked.value ? "••••" : cell.amounts
    .map(({ amount, currency }) => mixedCurrencies.value ? `${numberText(amount)} ${currency}` : numberText(amount))
    .join(", ");
  return `${cell.dateLabel} · Value ${val}`;
}

const tableColumns = computed(() => [
  { key: "col0", label: "Date", numeric: false },
  { key: "col1", label: "Value", numeric: !isPrivacyMasked.value && !mixedCurrencies.value },
]);

const tableRows = computed(() =>
  cells.value.flatMap((cell) => cell.amounts.map(({ amount, currency }) => ({
    col0: cell.dateLabel,
    col1: isPrivacyMasked.value ? "••••" : mixedCurrencies.value ? `${numberText(amount, 2)} ${currency}` : amount,
  }))),
);

function updateActive(index: number): void {
  if (!rows.value.length) return;
  activeIdx.value = bounded(index, rows.value.length - 1, 0);
}

function chooseDay(index: number): void {
  const item = rows.value[index];
  if (!item) return;
  pickedDay.value = item.day;
  emit("select", item.totals[0]!);
}

function cellIndex(event: PointerEvent, target: EventTarget | null): number | undefined {
  const cell = target instanceof Element ? target.closest<HTMLElement>("[data-plot-index]") : null;
  const host = event.currentTarget as Element | null;
  if (!cell || !host?.contains(cell)) return;
  return Number(cell.dataset.plotIndex);
}

function trackCell(event: PointerEvent): void {
  const index = cellIndex(event, document.elementFromPoint?.(event.clientX, event.clientY) ?? event.target);
  if (index !== undefined) updateActive(index);
}

function onSliderKeydown(event: KeyboardEvent): void {
  const count = rows.value.length;
  if (!count) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    chooseDay(clampedIndex.value);
    return;
  }
  navigation(event, clampedIndex.value, count, updateActive);
}

function onSliderPointerdown(event: PointerEvent): void {
  const index = cellIndex(event, event.target);
  if (index === undefined) return;
  const before = activeIdx.value;
  if (
    drag.start(event, {
      move: trackCell,
      commit: (release) => {
        if (release) trackCell(release);
        chooseDay(activeIdx.value);
      },
      restore: () => {
        activeIdx.value = before;
      },
    })
  ) {
    updateActive(index);
  }
}

function onSliderPointermove(event: PointerEvent): void {
  if (!drag.isActive() && !event.buttons) {
    activeIdx.value = cellIndex(event, event.target) ?? -1;
  }
}

function cellDataAttrs(index: number, kind: "in" | "out" | "flat", contrast: "bright" | "high" | undefined): Record<string, string> {
  return {
    "data-plot-index": String(index),
    "data-pnl": kind,
    ...(contrast ? { "data-contrast": contrast } : {}),
  };
}

function onSliderPointerleave(): void {
  if (!drag.isActive()) {
    activeIdx.value = -1;
  }
}
</script>

<template>
  <section
    v-if="loading"
    class="j3-pnl-calendar j3-pnl-calendar--loading"
    aria-busy="true"
    data-j3-cmp="J3PnLCalendar"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="2" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="!rows.length"
    class="j3-pnl-calendar j3-pnl-calendar--empty"
    data-j3-cmp="J3PnLCalendar"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No daily P&amp;L yet</span>
      <small class="j3-fin-empty-cap">Completed trading days populate this calendar.</small>
    </div>
  </section>
  <section
    v-else
    class="j3-pnl-calendar"
    data-j3-cmp="J3PnLCalendar"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-pnl-cal-head">
      <strong v-if="month">{{ month }}</strong>
      <div class="j3-pnl-cal-net">
        <small>Month net </small>
        <span v-if="mixedCurrencies" role="img" aria-label="Mixed currencies">—</span>
        <J3Money
          v-else
          :amount="net"
          :currency="normalizedCurrency"
          size="row"
          :kind="net > 0 ? 'in' : net < 0 ? 'out' : 'neutral'"
          signed
          code
          :selectable="selectable"
        />
      </div>
    </div>

    <div class="j3-plot">
      <div class="j3-plot-top">
        <strong class="j3-plot-title">{{ plotTitle }}</strong>
        <J3Button
          variant="tertiary"
          class="j3-plot-toggle"
          :selectable="false"
          :aria-pressed="tableView"
          @click="tableView = !tableView"
        >{{ tableView ? "View as chart" : "View as table" }}</J3Button>
      </div>
      <J3Table
        v-if="tableView"
        :label="plotTitle"
        :columns="tableColumns"
        :rows="tableRows"
        :selectable="selectable"
      />
      <div
        v-else
        class="j3-plot-body"
        :class="{ 'j3-private-until-hydrated': !isPrivacyMasked }"
        v-bind="privacyGuardAttrs"
        role="slider"
        tabindex="0"
        :aria-label="plotTitle"
        :aria-valuemin="1"
        :aria-valuemax="rows.length"
        :aria-valuenow="clampedIndex + 1"
        :aria-valuetext="describeIndex(clampedIndex)"
        @focus="updateActive(clampedIndex)"
        @blur="activeIdx = -1"
        @keydown="onSliderKeydown"
        @pointerdown="onSliderPointerdown"
        @pointermove="onSliderPointermove"
        @pointerleave="onSliderPointerleave"
      >
        <div class="j3-heat-calendar">
          <small v-for="weekday in WEEKDAYS" :key="weekday">{{ weekday }}</small>
          <template v-for="(cell, slot) in calendarSlots" :key="slot">
            <div
              v-if="cell"
              v-bind="cellDataAttrs(cell.index, cell.kind, cell.contrast)"
              :class="['j3-heat-cell', { 'j3-heat-cell--hot': cell.index === activeIdx }]"
              :style="cell.levelStyle"
            >
              <span>{{ cell.day }}</span>
              <small v-if="cell.shortValue && !isPrivacyMasked">
                {{ cell.shortValue }}
              </small>
            </div>
            <span v-else aria-hidden="true" />
          </template>
        </div>
        <output
          v-if="activeIdx >= 0"
          class="j3-plot-tip"
          role="tooltip"
        >
          {{ describeIndex(activeIdx) }}
        </output>
      </div>
    </div>

    <div v-if="picked" class="j3-pnl-cal-detail" role="status">
      <span>{{ month ? `${month} ${picked.day}` : picked.day }}</span>
      <J3Money
        v-for="total in picked.totals"
        :key="entryCurrency(total)"
        :amount="total.amount"
        :currency="entryCurrency(total)"
        size="row"
        :kind="total.amount > 0 ? 'in' : total.amount < 0 ? 'out' : 'neutral'"
        signed
        code
        :selectable="selectable"
      />
    </div>
  </section>
</template>
