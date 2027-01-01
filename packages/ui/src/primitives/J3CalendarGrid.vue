<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from "vue";
import J3Button from "../components/J3Button.vue";
import {
  addDays,
  buildMonthGrid,
  civilDate,
  formatMonthHeading,
  formatWordDate,
  MAX_YEAR,
  MIN_YEAR,
  monthHasEnabledDay,
  MONTHS,
  parseIso,
  WEEKDAYS,
  type CalendarDay,
  type J3DateRangeDisabledDates,
} from "./date-calendar";

export interface J3CalendarGridProps {
  mode?: "single" | "range";
  months?: 1 | 2;
  stacked?: boolean;
  stackedMonths?: number;
  viewMonth: Date;
  min?: string;
  max?: string;
  disabledDates?: J3DateRangeDisabledDates;
  selectedIso?: string;
  rangeStart?: string;
  rangeEnd?: string;
  isPreview?: boolean;
  previewInvalid?: boolean;
  todayIso?: string;
  showJump?: boolean;
  activeDraftIso?: string;
}

const props = withDefaults(defineProps<J3CalendarGridProps>(), {
  mode: "single",
  months: 1,
  stacked: false,
  stackedMonths: 6,
  min: undefined,
  max: undefined,
  disabledDates: undefined,
  selectedIso: "",
  rangeStart: "",
  rangeEnd: "",
  isPreview: false,
  previewInvalid: false,
  todayIso: "",
  showJump: false,
  activeDraftIso: "",
});

const emit = defineEmits<{
  "update:viewMonth": [month: Date];
  select: [iso: string];
  hover: [iso: string | null];
  "focus-day": [iso: string | null];
}>();

const rootEl = useTemplateRef<HTMLDivElement>("rootEl");
const focusedDayIso = ref<string | null>(null);
const jumpPaneIndex = ref<number | null>(null);
const jumpYear = ref<number>(props.viewMonth.getUTCFullYear());

interface MonthPane {
  index: number;
  date: Date;
  year: number;
  month: number;
  label: string;
  firstColumn: number;
  days: CalendarDay[];
}

function clampViewMonth(date: Date, count: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const total = year * 12 + month;
  const minTotal = MIN_YEAR * 12;
  const maxTotal = MAX_YEAR * 12 + Math.max(0, 12 - count);
  const clamped = Math.min(Math.max(total, minTotal), maxTotal);
  return civilDate(Math.floor(clamped / 12), clamped % 12, 1);
}

const effectiveMonthCount = computed<number>(() => {
  if (props.stacked) return Math.max(1, Math.min(12, Math.floor(props.stackedMonths)));
  return props.months === 2 ? 2 : 1;
});

const panes = computed<MonthPane[]>(() => {
  const count = effectiveMonthCount.value;
  const base = clampViewMonth(props.viewMonth, count);
  const baseYear = base.getUTCFullYear();
  const baseMonth = base.getUTCMonth();
  const out: MonthPane[] = [];
  for (let i = 0; i < count; i += 1) {
    const date = civilDate(baseYear, baseMonth + i, 1);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const days = buildMonthGrid(year, month, props.min, props.max, props.disabledDates);
    out.push({
      index: i,
      date,
      year,
      month,
      label: formatMonthHeading(date),
      firstColumn: ((date.getUTCDay() + 6) % 7) + 1,
      days,
    });
  }
  return out;
});

const allDays = computed<CalendarDay[]>(() => panes.value.flatMap((p) => p.days));

const canStepPrev = computed(
  () => props.viewMonth.getUTCFullYear() > MIN_YEAR || props.viewMonth.getUTCMonth() > 0,
);
const canStepNext = computed(() => {
  const lastPane = panes.value[panes.value.length - 1];
  if (!lastPane) return false;
  return lastPane.year < MAX_YEAR || lastPane.month < 11;
});
const canStepPrevYear = computed(() => props.viewMonth.getUTCFullYear() > MIN_YEAR);
const canStepNextYear = computed(() => {
  const lastPane = panes.value[panes.value.length - 1];
  return lastPane ? lastPane.year < MAX_YEAR : false;
});

const rovingDayIso = computed<string | null>(() => {
  const days = allDays.value;
  if (focusedDayIso.value && days.some((d) => d.iso === focusedDayIso.value && d.enabled)) {
    return focusedDayIso.value;
  }
  const preferred =
    props.mode === "range"
      ? props.rangeStart || props.activeDraftIso
      : props.activeDraftIso || props.selectedIso;
  if (preferred && days.some((d) => d.iso === preferred && d.enabled)) {
    return preferred;
  }
  if (props.todayIso && days.some((d) => d.iso === props.todayIso && d.enabled)) {
    return props.todayIso;
  }
  return days.find((d) => d.enabled)?.iso ?? null;
});

function stepMonth(delta: number): void {
  const count = effectiveMonthCount.value;
  const cur = clampViewMonth(props.viewMonth, count);
  const next = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() + delta, 1);
  const clamped = clampViewMonth(next, count);
  if (
    clamped.getUTCFullYear() === cur.getUTCFullYear() &&
    clamped.getUTCMonth() === cur.getUTCMonth()
  ) {
    return;
  }
  jumpPaneIndex.value = null;
  focusedDayIso.value = null;
  emit("update:viewMonth", clamped);
}

function openJump(paneIdx: number): void {
  if (jumpPaneIndex.value === paneIdx) {
    jumpPaneIndex.value = null;
    return;
  }
  const pane = panes.value[paneIdx];
  if (!pane) return;
  jumpYear.value = pane.year;
  jumpPaneIndex.value = paneIdx;
}

function stepJumpYear(delta: number): void {
  const next = jumpYear.value + delta;
  if (next < MIN_YEAR || next > MAX_YEAR) return;
  jumpYear.value = next;
}

async function chooseJumpMonth(monthIndex: number): Promise<void> {
  const paneOffset = jumpPaneIndex.value ?? 0;
  const chosenYear = jumpYear.value;
  const rawBase = civilDate(chosenYear, monthIndex - paneOffset, 1);
  const nextBase = clampViewMonth(rawBase, effectiveMonthCount.value);
  jumpPaneIndex.value = null;
  focusedDayIso.value = null;
  emit("update:viewMonth", nextBase);
  await nextTick();
  const targetPane = panes.value.find((p) => p.year === chosenYear && p.month === monthIndex) ?? panes.value[paneOffset] ?? panes.value[0];
  const targetIso = targetPane?.days.find((d) => d.enabled)?.iso ?? rovingDayIso.value;
  focusDayButton(targetIso);
}

function onCalKeydown(event: KeyboardEvent, paneIdx: number): void {
  if (event.key === "Escape" && jumpPaneIndex.value === paneIdx) {
    event.preventDefault();
    event.stopPropagation();
    jumpPaneIndex.value = null;
    void nextTick(() => {
      rootEl.value
        ?.querySelectorAll<HTMLButtonElement>("button.j3-date-picker-month-jump")
        ?.[paneIdx]?.focus();
    });
  }
}

function focusDayButton(iso: string | null): void {
  if (!iso) return;
  const btn = rootEl.value?.querySelector<HTMLButtonElement>(`button.j3-date-picker-day[data-iso="${iso}"]`);
  if (!btn || btn.disabled) return;
  focusedDayIso.value = iso;
  emit("focus-day", iso);
  btn.focus();
}

/** Puts focus on the grid's one tab stop: the chosen day, else today, else the first day that can be picked. */
function focusRovingDay(): void {
  focusDayButton(rovingDayIso.value);
}

function onDayFocus(iso: string): void {
  focusedDayIso.value = iso;
  emit("focus-day", iso);
}

function onDayMouseEnter(iso: string, enabled: boolean): void {
  if (props.mode === "range" && enabled) {
    emit("hover", iso);
  }
}

function onDaysMouseLeave(): void {
  if (props.mode === "range") {
    emit("hover", null);
  }
}

function isRangeStart(iso: string): boolean {
  return props.mode === "range" && Boolean(props.rangeStart) && iso === props.rangeStart;
}

function isRangeEnd(iso: string): boolean {
  return props.mode === "range" && Boolean(props.rangeEnd) && iso === props.rangeEnd;
}

function isInRange(iso: string): boolean {
  if (props.mode !== "range" || props.isPreview) return false;
  return Boolean(props.rangeStart && props.rangeEnd && iso >= props.rangeStart && iso <= props.rangeEnd);
}

function isInPreview(iso: string): boolean {
  if (props.mode !== "range" || !props.isPreview) return false;
  return Boolean(props.rangeStart && props.rangeEnd && iso >= props.rangeStart && iso <= props.rangeEnd);
}

function dayAriaPressed(iso: string): "true" | "false" {
  if (props.mode === "single") {
    return iso === props.selectedIso ? "true" : "false";
  }
  return isRangeStart(iso) || isRangeEnd(iso) ? "true" : "false";
}

function rangeMarker(iso: string): string {
  if (props.mode !== "range") return "";
  const isStart = isRangeStart(iso);
  const isEnd = isRangeEnd(iso);
  if (isStart && isEnd) return "1d";
  if (isStart) return "Start";
  if (isEnd) return "End";
  return "";
}

function dayAriaLabel(day: CalendarDay): string {
  if (props.mode === "single") return day.iso;
  const parts = [formatWordDate(day.iso)];
  if (isRangeStart(day.iso) && isRangeEnd(day.iso)) {
    parts.push("selected single day");
  } else if (isRangeStart(day.iso)) {
    parts.push("range start");
  } else if (isRangeEnd(day.iso)) {
    parts.push(props.isPreview ? "range end preview" : "range end");
  } else if (isInRange(day.iso)) {
    parts.push("in range");
  }
  return parts.join(", ");
}

async function moveMonthAndFocus(
  paneIdx: number,
  deltaMonths: number,
  preferredDayOfMonth: number,
  fallbackFromEnd: boolean,
): Promise<void> {
  const pane = panes.value[paneIdx];
  if (!pane) return;
  const targetMonth = civilDate(pane.year, pane.month + deltaMonths, 1);
  const targetYear = targetMonth.getUTCFullYear();
  const targetMonthIdx = targetMonth.getUTCMonth();
  if (!monthHasEnabledDay(targetYear, targetMonthIdx, props.min, props.max, props.disabledDates)) {
    const days = allDays.value;
    const boundary = deltaMonths > 0
      ? [...days].reverse().find((d) => d.enabled)
      : days.find((d) => d.enabled);
    if (boundary) focusDayButton(boundary.iso);
    return;
  }
  const count = effectiveMonthCount.value;
  const nextBase = clampViewMonth(civilDate(targetYear, targetMonthIdx - paneIdx, 1), count);
  emit("update:viewMonth", nextBase);
  focusedDayIso.value = null;
  await nextTick();
  const targetPane =
    panes.value.find((p) => p.year === targetYear && p.month === targetMonthIdx) ??
    panes.value[paneIdx] ??
    panes.value[0];
  const nextDays = targetPane?.days ?? allDays.value;
  const candidate = nextDays[Math.min(Math.max(0, preferredDayOfMonth - 1), nextDays.length - 1)];
  let targetIso: string | null = candidate?.enabled ? candidate.iso : null;
  if (!targetIso) {
    targetIso =
      (fallbackFromEnd
        ? [...nextDays].reverse().find((d) => d.enabled)
        : nextDays.find((d) => d.enabled))?.iso ?? rovingDayIso.value;
  }
  if (targetIso) {
    focusDayButton(targetIso);
  }
}

async function onDayKeydown(event: KeyboardEvent, paneIdx: number, dayIndexInPane: number): Promise<void> {
  const pane = panes.value[paneIdx];
  if (!pane) return;
  const days = pane.days;
  const currentDay = days[dayIndexInPane];
  if (!currentDay) return;

  if (event.key === "PageUp" || event.key === "PageDown") {
    event.preventDefault();
    const step = event.shiftKey && props.mode === "range" ? 12 : 1;
    const delta = event.key === "PageUp" ? -step : step;
    await moveMonthAndFocus(paneIdx, delta, currentDay.day, delta < 0);
    return;
  }

  if (event.key === "Home") {
    event.preventDefault();
    const first = days.find((d) => d.enabled);
    if (first) focusDayButton(first.iso);
    return;
  }

  if (event.key === "End") {
    event.preventDefault();
    const last = [...days].reverse().find((d) => d.enabled);
    if (last) focusDayButton(last.iso);
    return;
  }

  let dayDelta = 0;
  let stepDir = 0;
  if (event.key === "ArrowLeft") {
    dayDelta = -1;
    stepDir = -1;
  } else if (event.key === "ArrowRight") {
    dayDelta = 1;
    stepDir = 1;
  } else if (event.key === "ArrowUp") {
    dayDelta = -7;
    stepDir = -1;
  } else if (event.key === "ArrowDown") {
    dayDelta = 7;
    stepDir = 1;
  } else {
    return;
  }

  event.preventDefault();

  // Single-date mode preserves J3DatePicker's exact within-month clamping behavior.
  if (props.mode === "single") {
    const last = days.length - 1;
    let nextIdx = dayIndexInPane + dayDelta;
    if (nextIdx < 0) nextIdx = 0;
    if (nextIdx > last) nextIdx = last;
    if (!days[nextIdx]?.enabled && stepDir !== 0) {
      let probe = nextIdx;
      while (probe >= 0 && probe <= last && !days[probe].enabled) probe += stepDir;
      if (probe >= 0 && probe <= last && days[probe].enabled) {
        nextIdx = probe;
      } else {
        probe = nextIdx - stepDir;
        while (probe >= 0 && probe <= last && !days[probe].enabled) probe -= stepDir;
        if (probe >= 0 && probe <= last && days[probe].enabled) {
          nextIdx = probe;
        } else {
          return;
        }
      }
    }
    if (days[nextIdx]?.enabled) {
      focusDayButton(days[nextIdx].iso);
    }
    return;
  }

  // Range mode crosses month boundaries smoothly (including across 2 visible panes).
  let candidateIso = addDays(currentDay.iso, dayDelta);
  if (!candidateIso) return;

  // Walk past disabled dates in the step direction (bounded to 62 days).
  for (let steps = 0; steps < 62 && candidateIso; steps += 1) {
    const visible = allDays.value.find((d) => d.iso === candidateIso);
    if (visible) {
      if (visible.enabled) {
        focusDayButton(visible.iso);
        return;
      }
      candidateIso = addDays(candidateIso, stepDir);
      continue;
    }
    // Target is outside currently visible months: check if enabled and shift viewMonth.
    const parsed = parseIso(candidateIso, undefined, undefined, true);
    if (!parsed) return;
    const grid = buildMonthGrid(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      props.min,
      props.max,
      props.disabledDates,
    );
    const match = grid.find((d) => d.iso === candidateIso);
    if (match?.enabled) {
      const targetView =
        props.months === 2 && dayDelta > 0
          ? civilDate(parsed.getUTCFullYear(), parsed.getUTCMonth() - 1, 1)
          : civilDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1);
      emit("update:viewMonth", targetView);
      focusedDayIso.value = candidateIso;
      await nextTick();
      focusDayButton(candidateIso);
      return;
    }
    candidateIso = addDays(candidateIso, stepDir);
  }
}

function resetFocus(): void {
  focusedDayIso.value = null;
  jumpPaneIndex.value = null;
}

defineExpose({ focusDayButton, focusRovingDay, resetFocus });
</script>

<template>
  <div
    ref="rootEl"
    :class="[
      'j3-date-picker-months',
      stacked ? 'j3-date-picker-months--stacked' : months === 2 ? 'j3-date-picker-months--two' : undefined,
    ]"
    @mouseleave="onDaysMouseLeave"
  >
    <div
      v-for="(pane, paneIdx) in panes"
      :key="paneIdx"
      class="j3-date-picker-cal"
      @keydown="onCalKeydown($event, paneIdx)"
    >
      <div class="j3-date-picker-head">
        <div class="j3-date-picker-nav">
          <J3Button
            v-if="showJump && paneIdx === 0"
            variant="tertiary"
            aria-label="Previous year"
            :disabled="!canStepPrevYear"
            @click="stepMonth(-12)"
          >«</J3Button>
          <J3Button
            v-if="paneIdx === 0"
            aria-label="Previous month"
            :disabled="!canStepPrev"
            @click="stepMonth(-1)"
          >‹</J3Button>
        </div>

        <button
          v-if="showJump"
          type="button"
          class="j3-date-picker-month j3-date-picker-month-jump"
          :aria-expanded="jumpPaneIndex === paneIdx ? 'true' : 'false'"
          :aria-label="`Jump month and year, ${pane.label}`"
          @click="openJump(paneIdx)"
        >
          <span aria-live="polite">{{ pane.label }}</span>
        </button>
        <span v-else class="j3-date-picker-month" aria-live="polite">{{ pane.label }}</span>

        <div class="j3-date-picker-nav">
          <J3Button
            v-if="stacked ? paneIdx === 0 : paneIdx === panes.length - 1"
            aria-label="Next month"
            :disabled="!canStepNext"
            @click="stepMonth(1)"
          >›</J3Button>
          <J3Button
            v-if="showJump && (stacked ? paneIdx === 0 : paneIdx === panes.length - 1)"
            variant="tertiary"
            aria-label="Next year"
            :disabled="!canStepNextYear"
            @click="stepMonth(12)"
          >»</J3Button>
        </div>
      </div>

      <div
        v-if="showJump && jumpPaneIndex === paneIdx"
        class="j3-date-picker-jump"
        role="group"
        :aria-label="`Choose month in ${jumpYear}`"
      >
        <div class="j3-date-picker-jump-year">
          <J3Button aria-label="Previous year" :disabled="jumpYear <= MIN_YEAR" @click="stepJumpYear(-1)">‹</J3Button>
          <span class="j3-date-picker-jump-year-label">{{ jumpYear }}</span>
          <J3Button aria-label="Next year" :disabled="jumpYear >= MAX_YEAR" @click="stepJumpYear(1)">›</J3Button>
        </div>
        <div class="j3-date-picker-jump-months">
          <button
            v-for="(mLabel, mIdx) in MONTHS"
            :key="mLabel"
            type="button"
            class="j3-date-picker-jump-month"
            :aria-pressed="jumpYear === pane.year && mIdx === pane.month ? 'true' : 'false'"
            :disabled="!monthHasEnabledDay(jumpYear, mIdx, min, max, disabledDates)"
            @click="chooseJumpMonth(mIdx)"
          >{{ mLabel }}</button>
        </div>
      </div>

      <div v-else class="j3-date-picker-days">
        <small v-for="weekday in WEEKDAYS" :key="weekday">{{ weekday }}</small>
        <button
          v-for="(day, idx) in pane.days"
          :key="day.iso"
          type="button"
          class="j3-date-picker-day"
          :disabled="!day.enabled"
          :aria-label="dayAriaLabel(day)"
          v-bind="{
            'data-iso': day.iso,
            'data-day': day.weekday,
            'data-today': day.iso === todayIso ? 'true' : undefined,
            'data-range-start': isRangeStart(day.iso) ? 'true' : undefined,
            'data-range-end': isRangeEnd(day.iso) ? 'true' : undefined,
            'data-in-range': isInRange(day.iso) ? 'true' : undefined,
            'data-in-preview': isInPreview(day.iso) ? 'true' : undefined,
            'data-range-invalid': isInPreview(day.iso) && previewInvalid ? 'true' : undefined,
          }"
          :aria-pressed="dayAriaPressed(day.iso)"
          :tabindex="day.iso === rovingDayIso ? 0 : -1"
          :style="idx === 0 ? { gridColumnStart: pane.firstColumn } : undefined"
          @focus="onDayFocus(day.iso)"
          @mouseenter="onDayMouseEnter(day.iso, day.enabled)"
          @click="emit('select', day.iso)"
          @keydown="onDayKeydown($event, paneIdx, idx)"
        >
          <template v-if="mode === 'range'">
            <span class="j3-date-picker-day-num">{{ day.day }}</span>
            <span v-if="rangeMarker(day.iso)" class="j3-date-picker-day-tag" aria-hidden="true">{{ rangeMarker(day.iso) }}</span>
          </template>
          <template v-else>{{ day.day }}</template>
        </button>
      </div>
    </div>
  </div>
</template>
