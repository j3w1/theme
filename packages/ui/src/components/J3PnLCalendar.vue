<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";
import { useSelectable } from "../config";
import {
  finiteAmount,
  normalizeFinanceCurrency,
  resolvePnLCellPaint,
  type J3PnLCalendarEvents,
  type J3PnLCalendarProps,
  type J3PnLDay,
} from "../metadata/finance-planning";
import { bounded, navigation, useDrag } from "../primitives/charts";
import { J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Table from "./J3Table.vue";

export type {
  J3PnLCalendarEvents,
  J3PnLCalendarProps,
  J3PnLDay,
} from "../metadata/finance-planning";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const props = withDefaults(defineProps<J3PnLCalendarProps>(), {
  month: "Dec 2026",
  currency: "USD",
  days: undefined,
  startOffset: 2,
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
const picked = ref<J3PnLDay | null>(null);
const drag = useDrag();
let tracking = false;

const normalizedCurrency = computed(() => normalizeFinanceCurrency(props.currency));
const rows = computed(() => props.days ?? []);
const plotTitle = computed(() => `Daily result · ${normalizedCurrency.value}`);
const safeOffset = computed(() => {
  const n = Math.trunc(finiteAmount(props.startOffset));
  return ((n % 7) + 7) % 7;
});

const net = computed(() => rows.value.reduce((sum, d) => sum + finiteAmount(d.amount), 0));
const peak = computed(() =>
  Math.max(1, ...rows.value.map((d) => Math.abs(finiteAmount(d.amount)))),
);

const cells = computed(() =>
  rows.value.map((entry, index) => {
    const amount = finiteAmount(entry.amount);
    const paint = resolvePnLCellPaint(amount, peak.value);
    const dateLabel = `${props.month} · ${entry.day}`;
    return {
      key: `${entry.day}-${index}`,
      entry,
      amount,
      dateLabel,
      kind: paint.kind,
      levelStyle: paint.level > 0 ? { "--_j3-pnl-level": `${paint.level}%` } : undefined,
      shortValue: amount ? `${amount > 0 ? "+" : ""}${numberText(amount)}` : "",
    };
  }),
);

const clampedIndex = computed(() =>
  rows.value.length ? bounded(activeIdx.value, rows.value.length - 1, 0) : 0,
);

function describeIndex(index: number): string {
  const cell = cells.value[index];
  if (!cell) return "";
  const val = isPrivacyMasked.value ? "••••" : numberText(cell.amount);
  return `${cell.dateLabel} · Value ${val}`;
}

const tableColumns = computed(() => [
  { key: "col0", label: "Date", numeric: false },
  { key: "col1", label: "Value", numeric: !isPrivacyMasked.value },
]);

const tableRows = computed(() =>
  cells.value.map((cell) => ({
    col0: cell.dateLabel,
    col1: isPrivacyMasked.value ? "••••" : cell.amount,
  })),
);

function updateActive(index: number): void {
  if (!rows.value.length) return;
  activeIdx.value = bounded(index, rows.value.length - 1, 0);
}

function chooseDay(index: number): void {
  const item = rows.value[index];
  if (!item) return;
  picked.value = item;
  emit("select", item);
}

function hitFromPointer(event: PointerEvent): void {
  const count = rows.value.length;
  if (!count) return;
  const host = event.currentTarget as HTMLElement | null;
  if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-plot-index]");
    if (target && host?.contains(target)) {
      const idx = Number(target.dataset.plotIndex);
      if (Number.isInteger(idx)) {
        updateActive(idx);
        return;
      }
    }
  }
  if (!host) return;
  const box = host.getBoundingClientRect();
  if (box.width > 0) {
    updateActive(Math.floor(((event.clientX - box.left) / box.width) * count));
  }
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
  if (!rows.value.length) return;
  const before = activeIdx.value;
  if (
    drag.start(event, {
      move: hitFromPointer,
      commit: () => {
        if (activeIdx.value >= 0) chooseDay(activeIdx.value);
      },
      restore: () => {
        activeIdx.value = before;
      },
      finish: () => {
        tracking = false;
      },
    })
  ) {
    tracking = true;
    hitFromPointer(event);
  }
}

function onSliderPointermove(event: PointerEvent): void {
  if (!tracking && !event.buttons) {
    hitFromPointer(event);
  }
}

function cellDataAttrs(index: number, kind: "in" | "out" | "flat"): Record<string, string> {
  return {
    "data-plot-index": String(index),
    "data-pnl": kind,
  };
}

function onSliderPointerleave(): void {
  if (!tracking) {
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
      <strong>{{ month }}</strong>
      <div class="j3-pnl-cal-net">
        <small>Month net </small>
        <J3Money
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
        >
          {{ tableView ? "View as chart" : "View as table" }}
        </J3Button>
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
          <span v-for="pad in safeOffset" :key="`pad-${pad}`" aria-hidden="true" />
          <div
            v-for="(cell, index) in cells"
            :key="cell.key"
            v-bind="cellDataAttrs(index, cell.kind)"
            :class="['j3-heat-cell', { 'j3-heat-cell--hot': index === activeIdx }]"
            :style="cell.levelStyle"
            @pointermove.stop="activeIdx = index"
          >
            <span>{{ cell.entry.day }}</span>
            <small v-if="cell.amount && !isPrivacyMasked">
              {{ cell.shortValue }}
            </small>
          </div>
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
      <span>{{ month }} {{ picked.day }}</span>
      <J3Money
        :amount="picked.amount"
        :currency="normalizedCurrency"
        size="row"
        :kind="picked.amount > 0 ? 'in' : picked.amount < 0 ? 'out' : 'neutral'"
        signed
        code
        :selectable="selectable"
      />
    </div>
  </section>
</template>
