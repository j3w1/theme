<script lang="ts">
import { computed, defineComponent } from "vue";
import type { J3FieldControl } from "../metadata/field";
import { provideField } from "../primitives/field";

// Renderless boundary that isolates the nested J3TimePicker from any enclosing J3Field so
// J3FollowUpPicker's trigger alone owns field.id / labelId / describedBy in both DOM and SSR.
const FollowUpTimeFieldBoundary = /* @__PURE__ */ defineComponent({
  name: "J3FollowUpTimeFieldBoundary",
  setup(_, { slots }) {
    provideField(computed(() => undefined as unknown as J3FieldControl));
    return () => slots.default?.();
  },
});
</script>

<script setup lang="ts">
import {
  computed as vueComputed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide as vueProvide,
  ref,
  useAttrs,
  useId,
  useModel,
  useTemplateRef,
  watch,
} from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  followUpPickerDefaults,
  type J3FollowUpPickerEvents,
  type J3FollowUpPickerProps,
  type J3FollowUpValue,
} from "../metadata/follow-up-picker";
import { useField, useFieldsetDisabled } from "../primitives/field";
import { popupPlacementAnchorKey } from "../primitives/popup";
import {
  CALENDAR_WEEKDAYS,
  MONTHS,
  civilDate,
  formatFollowUpSummary,
  formatIsoDate,
  isDateDisabled,
  isFollowUpOverdue,
  isValueAllowed,
  normalizeDefaultTimes,
  normalizeFollowUpValue,
  normalizeWorkingDays,
  pad,
  parseBound,
  parseClockTime,
  parseIsoDate,
  resolveLocalClock,
  resolveQuickChoices,
  serializeFollowUpValue,
  type ResolvedQuickChoice,
} from "../primitives/follow-up";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";
import J3TimePicker from "./J3TimePicker.vue";

export type {
  J3FollowUpChoice,
  J3FollowUpChoiceContext,
  J3FollowUpClock,
  J3FollowUpDefaultTimes,
  J3FollowUpDisabledDays,
  J3FollowUpNow,
  J3FollowUpPastChoices,
  J3FollowUpPickerEvents,
  J3FollowUpPickerMethods,
  J3FollowUpPickerProps,
  J3FollowUpValue,
  J3FollowUpVariant,
} from "../metadata/follow-up-picker";

defineOptions({ name: "J3FollowUpPicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3FollowUpPickerProps>(), followUpPickerDefaults);
const emit = defineEmits<J3FollowUpPickerEvents>();
defineSlots<Record<never, never>>();

const attrs = useAttrs();
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const outerField = useField({ share: true });
const fieldsetDisabled = useFieldsetDisabled();

const own = useId();
const ids = {
  label: `${own}-label`,
  trigger: `${own}-trigger`,
  content: `${own}-content`,
  panel: `${own}-panel`,
  error: `${own}-error`,
};

const isDisabled = vueComputed(
  () => props.disabled || fieldsetDisabled.value || Boolean(outerField?.value?.disabled),
);
const isRequired = vueComputed(() => props.required || Boolean(outerField?.value?.required));
const isInvalid = vueComputed(() => Boolean(props.error) || Boolean(outerField?.value?.invalid));

const formName = vueComputed(() => (typeof attrs.name === "string" && attrs.name ? attrs.name : undefined));
const formAttr = vueComputed(() => (typeof attrs.form === "string" ? attrs.form : undefined));

const rootAttrs = vueComputed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "style" || key === "id" || key.startsWith("data-")) {
      out[key] = value;
    }
  }
  return out;
});

const controlAttrs = vueComputed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key === "class" ||
      key === "style" ||
      key === "id" ||
      key === "name" ||
      key === "form" ||
      key.startsWith("data-") ||
      key === "aria-label" ||
      key === "aria-labelledby" ||
      key === "aria-describedby" ||
      key === "aria-invalid" ||
      key === "aria-required"
    ) {
      continue;
    }
    out[key] = value;
  }
  return out;
});

const triggerId = vueComputed<string>(() => outerField?.value?.id ?? ids.trigger);
const describedBy = vueComputed<string | undefined>(() => {
  const base = props.error && !outerField?.value ? ids.error : outerField?.value?.describedBy;
  const caller = attrs["aria-describedby"] as string | undefined;
  return [base, caller].filter(Boolean).join(" ") || undefined;
});

const model = useModel(props, "modelValue");
const mounted = ref(false);
const liveTick = ref(0);
let liveTimer: ReturnType<typeof setInterval> | null = null;

function stopLiveClock(): void {
  if (liveTimer !== null) {
    clearInterval(liveTimer);
    liveTimer = null;
  }
}

function syncLiveClock(): void {
  stopLiveClock();
  if (!mounted.value || props.now != null) return;
  liveTimer = setInterval(() => {
    liveTick.value += 1;
  }, 30_000);
}

onMounted(() => {
  mounted.value = true;
  syncLiveClock();
});

onBeforeUnmount(() => {
  stopLiveClock();
});

watch(
  () => props.now,
  () => {
    syncLiveClock();
  },
);

const effectiveTimeZone = vueComputed(() => props.timeZone || config.value.timeZone);
const effectiveClock = vueComputed(() => {
  void liveTick.value;
  return resolveLocalClock(props.now, effectiveTimeZone.value, mounted.value);
});
const effectiveWorkingDays = vueComputed(() => normalizeWorkingDays(props.workingDays));
const effectiveDefaultTimes = vueComputed(() => normalizeDefaultTimes(props.defaultTimes));
const effectiveDefaultTime = vueComputed(() => parseClockTime(props.defaultTime) ?? "09:00");

const normalizedValue = vueComputed<J3FollowUpValue | null>(() =>
  normalizeFollowUpValue(model.value, props.dateOnly),
);

const serializedValue = vueComputed(() => serializeFollowUpValue(normalizedValue.value, props.dateOnly));
const overdue = vueComputed(() => isFollowUpOverdue(normalizedValue.value, effectiveClock.value, props.dateOnly));

const summaryText = vueComputed(() =>
  formatFollowUpSummary(normalizedValue.value, effectiveClock.value, props.dateOnly, props.use24h),
);

const canClear = vueComputed(() => Boolean(normalizedValue.value) && !isDisabled.value && !props.readonly);

const triggerAriaLabelledBy = vueComputed<string | undefined>(() => {
  if (attrs["aria-labelledby"]) return String(attrs["aria-labelledby"]);
  const parts: string[] = [];
  if (outerField?.value?.labelId) parts.push(outerField.value.labelId);
  else if (props.label) parts.push(ids.label);
  if (parts.length) {
    parts.push(ids.content);
    return parts.join(" ");
  }
  return undefined;
});

const triggerAriaLabel = vueComputed<string | undefined>(() => {
  if (triggerAriaLabelledBy.value) return undefined;
  if (attrs["aria-label"]) {
    const base = String(attrs["aria-label"]);
    return overdue.value ? `${base}, Overdue` : base;
  }
  const text = summaryText.value || props.placeholder || "Set follow-up";
  return overdue.value ? `Follow-up: ${text}, Overdue` : `Follow-up: ${text}`;
});

const panelAriaLabel = vueComputed(() =>
  view.value === "custom"
    ? props.dateOnly
      ? "Pick follow-up date"
      : "Pick follow-up date and time"
    : props.label
      ? `${props.label} quick choices`
      : "Follow-up choices",
);

// Controlled or uncontrolled open state; specimen mode starts open.
const specimenOpen = inject<boolean>("j3-specimen", false);
const ownOpen = ref(specimenOpen);
const popOpen = vueComputed<boolean>({
  get: () => (props.open !== undefined ? props.open : ownOpen.value),
  set: (next) => {
    const allowed = next && (isDisabled.value || props.readonly) ? false : next;
    if (allowed === popOpen.value) return;
    ownOpen.value = allowed;
    emit("update:open", allowed);
  },
});

watch(
  () => isDisabled.value || props.readonly,
  (locked) => {
    if (locked && popOpen.value) popOpen.value = false;
  },
);

const view = ref<"quick" | "custom">("quick");
const draftDate = ref<string>("");
const draftTime = ref<string>(effectiveDefaultTime.value);
const focusedDayIso = ref<string | null>(null);
const focusedChoiceId = ref<string | null>(null);

const controlEl = useTemplateRef<HTMLDivElement>("controlEl");
const triggerEl = useTemplateRef<HTMLButtonElement>("triggerEl");
const dialogEl = useTemplateRef<HTMLDivElement>("dialogEl");
const choicesEl = useTemplateRef<HTMLDivElement>("choicesEl");
const customBtnEl = useTemplateRef<HTMLButtonElement>("customBtnEl");
const customHeadEl = useTemplateRef<HTMLDivElement>("customHeadEl");
const daysEl = useTemplateRef<HTMLDivElement>("daysEl");

vueProvide(popupPlacementAnchorKey, () => controlEl.value);

function initialMonthForDraft(): Date {
  const fromDraft = parseIsoDate(draftDate.value);
  if (fromDraft) return civilDate(fromDraft.getUTCFullYear(), fromDraft.getUTCMonth(), 1);
  const minBound = parseBound(props.min);
  const maxBound = parseBound(props.max);
  let targetIso = effectiveClock.value?.date ?? null;
  if (targetIso) {
    if (minBound && targetIso < minBound.date) targetIso = minBound.date;
    else if (maxBound && targetIso > maxBound.date) targetIso = maxBound.date;
    const fromTarget = parseIsoDate(targetIso);
    if (fromTarget) return civilDate(fromTarget.getUTCFullYear(), fromTarget.getUTCMonth(), 1);
  }
  const fromMin = minBound ? parseIsoDate(minBound.date) : null;
  if (fromMin) return civilDate(fromMin.getUTCFullYear(), fromMin.getUTCMonth(), 1);
  const fromMax = maxBound ? parseIsoDate(maxBound.date) : null;
  if (fromMax) return civilDate(fromMax.getUTCFullYear(), fromMax.getUTCMonth(), 1);
  return civilDate(2026, 0, 1);
}

const viewMonth = ref<Date>(initialMonthForDraft());

const resolvedChoices = vueComputed<ResolvedQuickChoice[]>(() =>
  resolveQuickChoices({
    choices: props.choices,
    clock: effectiveClock.value,
    workingDays: effectiveWorkingDays.value,
    defaultTimes: effectiveDefaultTimes.value,
    dateOnly: props.dateOnly,
    use24h: props.use24h,
    pastChoices: props.pastChoices,
    min: props.min,
    max: props.max,
    disabledDays: props.disabledDays,
  }),
);

function isSameValue(a: J3FollowUpValue | null, b: J3FollowUpValue | null): boolean {
  if (!a || !b) return false;
  if (a.date !== b.date) return false;
  if (props.dateOnly) return true;
  return (a.time ?? "") === (b.time ?? "");
}

const selectedChoiceIndex = vueComputed<number>(() => {
  const cur = normalizedValue.value;
  if (!cur) return -1;
  return resolvedChoices.value.findIndex((choice) => isSameValue(choice.value, cur));
});

const rovingChoiceId = vueComputed<string | null>(() => {
  const list = resolvedChoices.value;
  if (focusedChoiceId.value && list.some((c) => c.id === focusedChoiceId.value && !c.disabled)) {
    return focusedChoiceId.value;
  }
  if (selectedChoiceIndex.value >= 0) {
    const sel = list[selectedChoiceIndex.value];
    if (sel && !sel.disabled) return sel.id;
  }
  return list.find((c) => !c.disabled)?.id ?? null;
});

function syncDraftFromModel(): void {
  const cur = normalizedValue.value;
  if (cur) {
    draftDate.value = cur.date;
    draftTime.value = cur.time ?? effectiveDefaultTime.value;
  } else {
    const today = effectiveClock.value?.date ?? "";
    draftDate.value =
      today && !isDateDisabled(today, props.min, props.max, props.disabledDays) ? today : "";
    draftTime.value = effectiveDefaultTime.value;
  }
  viewMonth.value = initialMonthForDraft();
  focusedDayIso.value = null;
}

watch(popOpen, (shown) => {
  if (shown) {
    if (props.now == null) liveTick.value += 1;
    view.value = "quick";
    focusedChoiceId.value = null;
    syncDraftFromModel();
  } else {
    view.value = "quick";
    focusedChoiceId.value = null;
  }
});

// Calendar calculations (Monday-first, matching J3DatePicker).
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

function monthHasEnabledDay(year: number, monthIndex: number): boolean {
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  const count = civilDate(year, monthIndex + 1, 0).getUTCDate();
  for (let day = 1; day <= count; day += 1) {
    const iso = formatIsoDate(civilDate(year, monthIndex, day));
    if (!isDateDisabled(iso, props.min, props.max, props.disabledDays)) return true;
  }
  return false;
}

const monthLabel = vueComputed(() => {
  const cur = viewMonth.value;
  return `${MONTHS[cur.getUTCMonth()]} ${pad(cur.getUTCFullYear(), 4)}`;
});

const firstColumn = vueComputed(() => {
  const dow = viewMonth.value.getUTCDay();
  return dow === 0 ? 7 : dow;
});

interface CalendarDay {
  iso: string;
  day: number;
  weekday: number;
  enabled: boolean;
  isToday: boolean;
}

const monthDays = vueComputed<CalendarDay[]>(() => {
  const cur = viewMonth.value;
  const year = cur.getUTCFullYear();
  const monthIndex = cur.getUTCMonth();
  const count = civilDate(year, monthIndex + 1, 0).getUTCDate();
  const todayIso = effectiveClock.value?.date ?? "";
  const out: CalendarDay[] = [];
  for (let day = 1; day <= count; day += 1) {
    const date = civilDate(year, monthIndex, day);
    const iso = formatIsoDate(date);
    out.push({
      iso,
      day,
      weekday: date.getUTCDay(),
      enabled: !isDateDisabled(iso, props.min, props.max, props.disabledDays),
      isToday: Boolean(todayIso && iso === todayIso),
    });
  }
  return out;
});

const rovingDayIso = vueComputed<string | null>(() => {
  const days = monthDays.value;
  if (focusedDayIso.value && days.some((d) => d.iso === focusedDayIso.value && d.enabled)) {
    return focusedDayIso.value;
  }
  if (draftDate.value && days.some((d) => d.iso === draftDate.value && d.enabled)) {
    return draftDate.value;
  }
  const today = days.find((d) => d.isToday && d.enabled);
  if (today) return today.iso;
  return days.find((d) => d.enabled)?.iso ?? null;
});

const canStepPrev = vueComputed(() => {
  const cur = viewMonth.value;
  const prev = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() - 1, 1);
  if (prev.getUTCFullYear() < MIN_YEAR) return false;
  const minBound = parseBound(props.min);
  if (!minBound) return true;
  const lastOfPrev = formatIsoDate(civilDate(prev.getUTCFullYear(), prev.getUTCMonth() + 1, 0));
  return lastOfPrev >= minBound.date;
});

const canStepNext = vueComputed(() => {
  const cur = viewMonth.value;
  const next = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1);
  if (next.getUTCFullYear() > MAX_YEAR) return false;
  const maxBound = parseBound(props.max);
  if (!maxBound) return true;
  const firstOfNext = formatIsoDate(next);
  return firstOfNext <= maxBound.date;
});

function stepMonth(delta: number): void {
  const cur = viewMonth.value;
  const next = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() + delta, 1);
  if (next.getUTCFullYear() < MIN_YEAR || next.getUTCFullYear() > MAX_YEAR) return;
  viewMonth.value = next;
  focusedDayIso.value = null;
}

const draftCandidate = vueComputed<J3FollowUpValue | null>(() => {
  if (!draftDate.value) return null;
  if (props.dateOnly) return { date: draftDate.value };
  const normTime = parseClockTime(draftTime.value);
  return normTime ? { date: draftDate.value, time: normTime } : null;
});

const canCommitCustom = vueComputed(() =>
  Boolean(
    draftCandidate.value &&
      isValueAllowed(draftCandidate.value, props.min, props.max, props.disabledDays, props.dateOnly),
  ),
);

const customRangeError = vueComputed<string | null>(() => {
  if (!draftCandidate.value) return null;
  if (canCommitCustom.value) return null;
  return "Choose a date and time within the allowed range.";
});

function commitValue(next: J3FollowUpValue | null, close?: () => void): void {
  if (isDisabled.value || props.readonly) return;
  const normalized = normalizeFollowUpValue(next, props.dateOnly);
  model.value = normalized;
  emit("change", normalized);
  if (close) close();
  else popOpen.value = false;
}

function selectChoice(choice: ResolvedQuickChoice, close: () => void): void {
  if (choice.disabled || isDisabled.value || props.readonly) return;
  commitValue(choice.value, close);
}

function clearValue(close?: () => void): void {
  if (isDisabled.value || props.readonly) return;
  commitValue(null, close);
  if (!close) {
    void nextTick(() => triggerEl.value?.focus());
  }
}

function selectCalendarDay(iso: string, close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  if (isDateDisabled(iso, props.min, props.max, props.disabledDays)) return;
  draftDate.value = iso;
  focusedDayIso.value = iso;
  if (props.dateOnly) {
    commitValue({ date: iso }, close);
  }
}

function onDraftTimeChange(nextTime: string): void {
  draftTime.value = nextTime;
}

function commitCustom(close: () => void): void {
  if (!canCommitCustom.value || !draftCandidate.value) return;
  commitValue(draftCandidate.value, close);
}

async function openCustomView(): Promise<void> {
  syncDraftFromModel();
  view.value = "custom";
  await nextTick();
  const target = rovingDayIso.value;
  if (target) {
    focusDayButton(target);
    return;
  }
  const backButton = customHeadEl.value?.querySelector<HTMLButtonElement>("button:not(:disabled)");
  if (backButton) {
    backButton.focus();
    return;
  }
  dialogEl.value?.focus();
}

async function backToQuick(): Promise<void> {
  view.value = "quick";
  await nextTick();
  const targetChoice =
    choicesEl.value?.querySelector<HTMLButtonElement>('button.j3-follow-up-picker-choice[tabindex="0"]:not(:disabled)') ??
    choicesEl.value?.querySelector<HTMLButtonElement>("button.j3-follow-up-picker-choice:not(:disabled)");
  if (targetChoice) {
    targetChoice.focus();
    return;
  }
  if (customBtnEl.value) {
    customBtnEl.value.focus();
    return;
  }
  dialogEl.value?.focus();
}

function onTriggerClick(toggle: () => void): void {
  if (isDisabled.value || props.readonly) return;
  toggle();
}

function onChoiceKeydown(event: KeyboardEvent, index: number): void {
  const buttons = Array.from(
    choicesEl.value?.querySelectorAll<HTMLButtonElement>("button.j3-follow-up-picker-choice") ?? [],
  );
  if (!buttons.length) return;
  const enabledIndices = buttons.map((b, i) => (b.disabled ? -1 : i)).filter((i) => i >= 0);
  if (!enabledIndices.length) return;
  const pos = enabledIndices.indexOf(index);
  let targetIdx = -1;
  if (event.key === "ArrowDown") {
    targetIdx = enabledIndices[(pos + 1) % enabledIndices.length];
  } else if (event.key === "ArrowUp") {
    targetIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
  } else if (event.key === "Home") {
    targetIdx = enabledIndices[0];
  } else if (event.key === "End") {
    targetIdx = enabledIndices[enabledIndices.length - 1];
  } else {
    return;
  }
  event.preventDefault();
  const targetChoice = resolvedChoices.value[targetIdx];
  if (targetChoice) focusedChoiceId.value = targetChoice.id;
  buttons[targetIdx]?.focus();
}

function focusDayButton(iso: string | null): void {
  if (!iso) return;
  const idx = monthDays.value.findIndex((d) => d.iso === iso);
  if (idx < 0) return;
  focusedDayIso.value = iso;
  daysEl.value?.querySelectorAll<HTMLButtonElement>("button.j3-follow-up-picker-day")?.[idx]?.focus();
}

async function onDayKeydown(event: KeyboardEvent, index: number): Promise<void> {
  const days = monthDays.value;
  const last = days.length - 1;

  if (event.key === "PageUp" || event.key === "PageDown") {
    event.preventDefault();
    const delta = event.key === "PageUp" ? -1 : 1;
    const cur = viewMonth.value;
    const nextMonth = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() + delta, 1);
    if (!monthHasEnabledDay(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth())) {
      const boundary = delta > 0 ? [...days].reverse().find((d) => d.enabled) : days.find((d) => d.enabled);
      if (boundary) focusDayButton(boundary.iso);
      return;
    }
    const dayOfMonth = days[index]?.day ?? 1;
    viewMonth.value = nextMonth;
    focusedDayIso.value = null;
    const nextDays = monthDays.value;
    const candidate = nextDays[Math.min(dayOfMonth - 1, nextDays.length - 1)];
    let targetIso: string | null = candidate?.enabled ? candidate.iso : null;
    if (!targetIso) {
      targetIso =
        (delta < 0 ? [...nextDays].reverse().find((d) => d.enabled) : nextDays.find((d) => d.enabled))?.iso ??
        rovingDayIso.value;
    }
    if (targetIso) focusedDayIso.value = targetIso;
    await nextTick();
    focusDayButton(targetIso);
    return;
  }

  let nextIdx = -1;
  let stepDir = 0;
  if (event.key === "ArrowLeft") {
    nextIdx = index - 1;
    stepDir = -1;
  } else if (event.key === "ArrowRight") {
    nextIdx = index + 1;
    stepDir = 1;
  } else if (event.key === "ArrowUp") {
    nextIdx = index - 7;
    stepDir = -1;
  } else if (event.key === "ArrowDown") {
    nextIdx = index + 7;
    stepDir = 1;
  } else if (event.key === "Home") {
    nextIdx = days.findIndex((d) => d.enabled);
  } else if (event.key === "End") {
    for (let i = last; i >= 0; i -= 1) {
      if (days[i].enabled) {
        nextIdx = i;
        break;
      }
    }
  } else {
    return;
  }

  event.preventDefault();
  if (nextIdx < 0) nextIdx = 0;
  if (nextIdx > last) nextIdx = last;

  if (!days[nextIdx]?.enabled && stepDir !== 0) {
    let probe = nextIdx;
    while (probe >= 0 && probe <= last && !days[probe].enabled) {
      probe += stepDir;
    }
    if (probe >= 0 && probe <= last && days[probe].enabled) {
      nextIdx = probe;
    } else {
      probe = nextIdx - stepDir;
      while (probe >= 0 && probe <= last && !days[probe].enabled) {
        probe -= stepDir;
      }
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
}

defineExpose({
  focus: () => triggerEl.value?.focus(),
  clear: () => clearValue(),
});
</script>

<template>
  <div
    class="j3-follow-up-picker"
    :class="{
      'j3-follow-up-picker--button': variant === 'button',
      'j3-follow-up-picker--invalid': isInvalid,
      'j3-follow-up-picker--overdue': overdue,
      'j3-follow-up-picker--disabled': isDisabled,
    }"
    data-j3-cmp="J3FollowUpPicker"
    :data-j3-selectable="String(selectable)"
    v-bind="{ ...rootAttrs, 'data-variant': variant, 'data-overdue': overdue ? 'true' : undefined }"
  >
    <input
      v-if="formName"
      type="hidden"
      :name="formName"
      :form="formAttr"
      :value="serializedValue"
      :disabled="isDisabled"
    />
    <input
      v-if="dateName"
      type="hidden"
      :name="dateName"
      :form="formAttr"
      :value="normalizedValue?.date ?? ''"
      :disabled="isDisabled"
    />
    <input
      v-if="timeName && !dateOnly"
      type="hidden"
      :name="timeName"
      :form="formAttr"
      :value="normalizedValue?.time ?? ''"
      :disabled="isDisabled"
    />

    <label v-if="label && !outerField" :id="ids.label" :for="triggerId" class="j3-follow-up-picker-label">
      {{ label }}<span v-if="isRequired" class="j3-follow-up-picker-req" aria-hidden="true"> *</span>
    </label>

    <J3Popover
      :label="panelAriaLabel"
      :open="popOpen"
      :disabled="isDisabled || readonly"
      :selectable="selectable"
      @update:open="popOpen = $event"
    >
      <template #trigger="{ toggle, open: isPopOpen }">
        <div
          ref="controlEl"
          class="j3-follow-up-picker-control"
          :class="{
            'j3-follow-up-picker-control--open': isPopOpen,
            'j3-follow-up-picker-control--button': variant === 'button',
            'j3-follow-up-picker-control--invalid': isInvalid,
            'j3-follow-up-picker-control--overdue': overdue,
            'j3-follow-up-picker-control--disabled': isDisabled,
          }"
        >
          <button
            :id="triggerId"
            ref="triggerEl"
            type="button"
            class="j3-follow-up-picker-trigger"
            v-bind="controlAttrs"
            :aria-expanded="isPopOpen ? 'true' : 'false'"
            :aria-controls="isPopOpen ? ids.panel : undefined"
            aria-haspopup="dialog"
            :aria-labelledby="triggerAriaLabelledBy"
            :aria-label="triggerAriaLabel"
            :aria-describedby="describedBy"
            :aria-invalid="isInvalid ? 'true' : undefined"
            :aria-required="isRequired ? 'true' : undefined"
            :aria-readonly="readonly ? 'true' : undefined"
            :disabled="isDisabled"
            @click="onTriggerClick(toggle)"
          >
            <span :id="ids.content" class="j3-follow-up-picker-content">
              <span
                class="j3-follow-up-picker-value"
                :class="{ 'j3-follow-up-picker-value--placeholder': !summaryText }"
              >
                {{ summaryText || placeholder }}
              </span>
              <span v-if="overdue" class="j3-follow-up-picker-overdue">
                <svg
                  class="j3-follow-up-picker-overdue-icon"
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.25"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 1.25 9 8.5H1L5 1.25Z" />
                  <path d="M5 4.2v1.8" />
                  <circle cx="5" cy="7.2" r="0.45" fill="currentColor" stroke="none" />
                </svg>
                <span> Overdue</span>
              </span>
            </span>
            <span class="j3-follow-up-picker-end" aria-hidden="true">
              <svg
                class="j3-follow-up-picker-chevron"
                width="8"
                height="5"
                viewBox="0 0 8 5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M.75 .75 4 4.25 7.25 .75" />
              </svg>
            </span>
          </button>

          <button
            v-if="canClear"
            type="button"
            class="j3-follow-up-picker-clear"
            aria-label="Clear follow-up"
            @click.stop="clearValue()"
          >
            <svg
              width="7"
              height="7"
              viewBox="0 0 7 7"
              fill="none"
              stroke="currentColor"
              stroke-width="1.25"
              stroke-linecap="square"
              aria-hidden="true"
            >
              <path d="M1 1 6 6M6 1 1 6" />
            </svg>
          </button>
        </div>
      </template>

      <template #default="{ close }">
        <div
          :id="ids.panel"
          ref="dialogEl"
          role="dialog"
          :aria-label="panelAriaLabel"
          tabindex="-1"
          class="j3-follow-up-picker-dialog"
        >
          <template v-if="view === 'quick'">
            <div
              v-if="resolvedChoices.length"
              ref="choicesEl"
              class="j3-follow-up-picker-choices"
              role="listbox"
              :aria-label="panelAriaLabel"
            >
              <button
                v-for="(choice, idx) in resolvedChoices"
                :key="choice.id"
                type="button"
                role="option"
                class="j3-follow-up-picker-choice"
                :disabled="choice.disabled"
                :aria-selected="idx === selectedChoiceIndex ? 'true' : 'false'"
                :tabindex="choice.id === rovingChoiceId ? 0 : -1"
                @focus="focusedChoiceId = choice.id"
                @click="selectChoice(choice, close)"
                @keydown="onChoiceKeydown($event, idx)"
              >
                <span class="j3-follow-up-picker-choice-label">{{ choice.label }}</span>
                <span class="j3-follow-up-picker-choice-meta">
                  <span class="j3-follow-up-picker-choice-detail">{{ choice.detail }}</span>
                  <span
                    v-if="idx === selectedChoiceIndex"
                    class="j3-follow-up-picker-tick"
                    aria-hidden="true"
                  >✓</span>
                </span>
              </button>
            </div>
            <p v-else class="j3-follow-up-picker-empty">No quick choices available.</p>

            <div class="j3-follow-up-picker-actions">
              <button
                ref="customBtnEl"
                type="button"
                class="j3-follow-up-picker-custom-btn"
                @click="openCustomView()"
              >
                <span>{{ dateOnly ? "Pick date" : "Pick date and time" }}</span>
                <span class="j3-follow-up-picker-arrow" aria-hidden="true">›</span>
              </button>
              <div v-if="canClear" class="j3-follow-up-picker-quick-footer">
                <J3Button variant="tertiary" @click="clearValue(close)">Clear</J3Button>
              </div>
            </div>
          </template>

          <template v-else>
            <div ref="customHeadEl" class="j3-follow-up-picker-custom-head">
              <J3Button variant="tertiary" aria-label="Back to quick choices" @click="backToQuick()">‹ Back</J3Button>
              <span class="j3-follow-up-picker-custom-title">
                {{ dateOnly ? "Pick date" : "Pick date and time" }}
              </span>
            </div>

            <div class="j3-follow-up-picker-cal">
              <div class="j3-follow-up-picker-head">
                <J3Button aria-label="Previous month" :disabled="!canStepPrev" @click="stepMonth(-1)">‹</J3Button>
                <span class="j3-follow-up-picker-month" aria-live="polite">{{ monthLabel }}</span>
                <J3Button aria-label="Next month" :disabled="!canStepNext" @click="stepMonth(1)">›</J3Button>
              </div>
              <div ref="daysEl" class="j3-follow-up-picker-days">
                <small v-for="weekday in CALENDAR_WEEKDAYS" :key="weekday">{{ weekday }}</small>
                <button
                  v-for="(day, idx) in monthDays"
                  :key="day.iso"
                  type="button"
                  class="j3-follow-up-picker-day"
                  :disabled="!day.enabled"
                  :aria-label="day.iso"
                  v-bind="{ 'data-day': day.weekday, 'data-today': day.isToday ? 'true' : undefined }"
                  :aria-pressed="day.iso === draftDate ? 'true' : 'false'"
                  :tabindex="day.iso === rovingDayIso ? 0 : -1"
                  :style="idx === 0 ? { gridColumnStart: firstColumn } : undefined"
                  @focus="focusedDayIso = day.iso"
                  @click="selectCalendarDay(day.iso, close)"
                  @keydown="onDayKeydown($event, idx)"
                >{{ day.day }}</button>
              </div>
            </div>

            <div v-if="!dateOnly" class="j3-follow-up-picker-time">
              <FollowUpTimeFieldBoundary>
                <J3TimePicker
                  label="Time"
                  :model-value="draftTime"
                  :use24h="use24h"
                  :minute-step="minuteStep"
                  :disabled="isDisabled"
                  :readonly="readonly"
                  :selectable="selectable"
                  @update:model-value="onDraftTimeChange"
                />
              </FollowUpTimeFieldBoundary>
            </div>

            <p v-if="customRangeError" role="alert" class="j3-follow-up-picker-range-error">
              <span aria-hidden="true">×</span> {{ customRangeError }}
            </p>

            <div class="j3-follow-up-picker-footer">
              <J3Button v-if="canClear" variant="tertiary" @click="clearValue(close)">Clear</J3Button>
              <span v-else />
              <J3Button v-if="!dateOnly" variant="primary" :disabled="!canCommitCustom" @click="commitCustom(close)">Set</J3Button>
            </div>
          </template>
        </div>
      </template>
    </J3Popover>

    <p v-if="error && !outerField" :id="ids.error" role="alert" class="j3-follow-up-picker-error">
      <span aria-hidden="true">×</span> {{ error }}
    </p>
  </div>
</template>
