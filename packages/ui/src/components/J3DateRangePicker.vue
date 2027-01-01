<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useAttrs,
  useId,
  useModel,
  useTemplateRef,
  watch,
} from "vue";
import { useSelectable } from "../config";
import {
  dateRangePickerDefaults,
  type J3DateRangePickerEvents,
  type J3DateRangePickerProps,
  type J3DateRangeValue,
} from "../metadata/date-range-picker";
import {
  civilDate,
  closestSelectableBase,
  defaultRangePresets,
  formatDayCount,
  formatIso,
  formatRangeSummary,
  formatShortDate,
  formatWordDate,
  normalizeDateInput,
  parseIso,
  todayDate,
  todayLocalCivil,
  validateDateRange,
} from "../primitives/date-calendar";
import { useField, useFieldsetDisabled } from "../primitives/field";
import J3CalendarGrid from "../primitives/J3CalendarGrid.vue";
import { popupPlacementAnchorKey } from "../primitives/popup";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";

export type {
  J3DateRangeDisabledDates,
  J3DateRangePickerEvents,
  J3DateRangePickerMethods,
  J3DateRangePickerProps,
  J3DateRangePreset,
  J3DateRangeValue,
} from "../metadata/date-range-picker";

defineOptions({ name: "J3DateRangePicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3DateRangePickerProps>(), dateRangePickerDefaults);
const emit = defineEmits<J3DateRangePickerEvents>();
defineSlots<Record<never, never>>();

const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const outerField = useField({ share: true });
const fieldsetDisabled = useFieldsetDisabled();

const isDisabled = computed(
  () => props.disabled || fieldsetDisabled.value || Boolean(outerField?.value?.disabled),
);
const isRequired = computed(() => props.required || Boolean(outerField?.value?.required));
const inField = computed(() => Boolean(outerField?.value));

const uid = useId();
const startInputId = computed(() => outerField?.value?.id ?? `${uid}-start`);
const endInputId = computed(() => `${uid}-end`);
const startHintLabelId = `${uid}-start-sr`;
const endHintLabelId = `${uid}-end-sr`;
const labelId = computed(() => outerField?.value?.labelId ?? `${uid}-label`);
const errorId = computed(() => `${uid}-error`);
const dialogId = `${uid}-calendar`;

const rootAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "style" || key.startsWith("data-")) {
      out[key] = value;
    }
  }
  if (isInvalid.value) out["data-j3-invalid"] = "true";
  if (isDisabled.value) out["data-j3-disabled"] = "true";
  return out;
});

const baseFormName = computed(() => (typeof attrs.name === "string" && attrs.name ? attrs.name : undefined));
const resolvedStartName = computed(() => props.startName || (baseFormName.value ? `${baseFormName.value}-start` : undefined));
const resolvedEndName = computed(() => props.endName || (baseFormName.value ? `${baseFormName.value}-end` : undefined));
const formAttr = computed(() => (typeof attrs.form === "string" ? attrs.form : undefined));

const boxEl = useTemplateRef<HTMLDivElement>("boxEl");
const hiddenStartEl = useTemplateRef<HTMLInputElement>("hiddenStartEl");
const hiddenEndEl = useTemplateRef<HTMLInputElement>("hiddenEndEl");
const startInputEl = useTemplateRef<HTMLInputElement>("startInputEl");
const endInputEl = useTemplateRef<HTMLInputElement>("endInputEl");
const calendarRef = useTemplateRef<InstanceType<typeof J3CalendarGrid>>("calendarRef");

provide(popupPlacementAnchorKey, () => boxEl.value);

const mounted = ref(false);
const isNarrowViewport = ref(false);
const isCoarsePointer = ref(false);
const popOpen = ref(inject<boolean>("j3-specimen", false));

function deterministicFallbackToday(): Date {
  const fromModel = props.modelValue?.start ? parseIso(props.modelValue.start, undefined, undefined, true) : null;
  if (fromModel) return fromModel;
  const fromMin = props.min ? parseIso(props.min, undefined, undefined, true) : null;
  if (fromMin) return fromMin;
  const fromMax = props.max ? parseIso(props.max, undefined, undefined, true) : null;
  if (fromMax) return fromMax;
  return civilDate(2026, 11, 12);
}

const initialBase = deterministicFallbackToday();
const viewMonth = ref(civilDate(initialBase.getUTCFullYear(), initialBase.getUTCMonth(), 1));
const todayIso = ref(formatIso(initialBase));

const model = useModel(props, "modelValue");
const pendingCommit = ref<J3DateRangeValue | null>(null);
let commitSeq = 0;

const effectiveRange = computed<J3DateRangeValue>(() =>
  pendingCommit.value ?? {
    start: model.value?.start ?? "",
    end: model.value?.end ?? "",
  },
);

const startDraft = ref<string | undefined>(undefined);
const endDraft = ref<string | undefined>(undefined);
const editingStart = ref(false);
const editingEnd = ref(false);
const internalError = ref<string | undefined>(undefined);

const pickingStart = ref<string | null>(null);
const hoverIso = ref<string | null>(null);
const focusedCalendarIso = ref<string | null>(null);
const previewSource = ref<"hover" | "focus" | null>(null);
const calendarNotice = ref<string>("");
const liveAnnouncement = ref<string>("");

const hasValue = computed(() => Boolean(effectiveRange.value.start || effectiveRange.value.end));

const startDisplay = computed(() => {
  const raw = startDraft.value ?? effectiveRange.value.start;
  if (editingStart.value || internalError.value || startDraft.value !== undefined) return raw;
  return formatShortDate(raw, mounted.value);
});

const endDisplay = computed(() => {
  const raw = endDraft.value ?? effectiveRange.value.end;
  if (editingEnd.value || internalError.value || endDraft.value !== undefined) return raw;
  return formatShortDate(raw, mounted.value);
});

const effectiveError = computed(() => props.error || internalError.value);
const isInvalid = computed(() => Boolean(effectiveError.value || outerField?.value?.invalid));
const showOwnError = computed(() => Boolean(effectiveError.value && (!inField.value || !outerField?.value?.invalid)));

const describedBy = computed(() => {
  const parts: string[] = [];
  if (outerField?.value?.describedBy) parts.push(outerField.value.describedBy);
  if (showOwnError.value) parts.push(errorId.value);
  return parts.length ? parts.join(" ") : undefined;
});

const monthCount = computed<1 | 2>(() => (isNarrowViewport.value || isCoarsePointer.value ? 1 : 2));

const limits = computed(() => ({
  min: props.min,
  max: props.max,
  maxSpan: props.maxSpan,
  disabledDates: props.disabledDates,
}));

const previewState = computed(() => {
  if (!pickingStart.value) {
    return {
      start: effectiveRange.value.start,
      end: effectiveRange.value.end,
      isPreview: false,
      invalid: false,
      error: undefined as string | undefined,
    };
  }
  const candidateEnd =
    previewSource.value === "focus"
      ? (focusedCalendarIso.value ?? hoverIso.value)
      : (hoverIso.value ?? focusedCalendarIso.value);
  if (candidateEnd && candidateEnd >= pickingStart.value) {
    const check = validateDateRange(pickingStart.value, candidateEnd, limits.value);
    return {
      start: pickingStart.value,
      end: candidateEnd,
      isPreview: true,
      invalid: !check.valid,
      error: check.error,
    };
  }
  return {
    start: pickingStart.value,
    end: "",
    isPreview: true,
    invalid: false,
    error: undefined as string | undefined,
  };
});

const summaryText = computed(() => {
  if (pickingStart.value) {
    if (previewState.value.end) {
      return formatRangeSummary(previewState.value.start, previewState.value.end);
    }
    return `Start: ${formatWordDate(pickingStart.value)} — Choose end date`;
  }
  return formatRangeSummary(effectiveRange.value.start, effectiveRange.value.end);
});

const calendarHintText = computed(() => {
  if (calendarNotice.value) return calendarNotice.value;
  if (previewState.value.invalid && previewState.value.error) return previewState.value.error;
  if (props.maxSpan !== undefined && Number.isFinite(props.maxSpan) && props.maxSpan > 0) {
    return `Max ${formatDayCount(Math.floor(props.maxSpan))}`;
  }
  return "";
});

const resolvedPresets = computed(() => {
  if (props.presets === false) return [];
  const list = props.presets !== undefined ? props.presets : defaultRangePresets();
  const baseToday = todayIso.value;
  return list.map((preset) => {
    const range = typeof preset.value === "function" ? preset.value(baseToday) : preset.value;
    const check = validateDateRange(range.start, range.end, limits.value);
    const active =
      Boolean(range.start && range.end) &&
      effectiveRange.value.start === range.start &&
      effectiveRange.value.end === range.end;
    return {
      label: preset.label,
      range,
      valid: check.valid,
      active,
    };
  });
});

let narrowMql: MediaQueryList | null = null;
let coarseMql: MediaQueryList | null = null;
let midnightTimer: ReturnType<typeof setTimeout> | null = null;

function updateViewportFlags(): void {
  if (typeof window === "undefined") return;
  isNarrowViewport.value = narrowMql ? narrowMql.matches : window.innerWidth <= 680;
  isCoarsePointer.value = coarseMql ? coarseMql.matches : false;
}

function clearMidnightTimer(): void {
  if (midnightTimer !== null) {
    clearTimeout(midnightTimer);
    midnightTimer = null;
  }
}

function scheduleMidnightRefresh(): void {
  clearMidnightTimer();
  if (!popOpen.value) return;
  const now = todayDate();
  const nextMidnight = new Date(now.getTime());
  nextMidnight.setHours(24, 0, 0, 50);
  const delay = Math.max(50, nextMidnight.getTime() - now.getTime());
  midnightTimer = setTimeout(() => {
    todayIso.value = formatIso(todayLocalCivil());
    scheduleMidnightRefresh();
  }, delay);
}

function showInitialMonth(): void {
  const now = mounted.value ? todayLocalCivil() : deterministicFallbackToday();
  todayIso.value = formatIso(now);
  const draftStartNorm = startDraft.value !== undefined ? normalizeDateInput(startDraft.value) : "";
  const rawBase =
    parseIso(draftStartNorm, undefined, undefined, true) ??
    parseIso(effectiveRange.value.start, undefined, undefined, true) ??
    now;
  const base = closestSelectableBase(rawBase, props.min, props.max);
  viewMonth.value = civilDate(base.getUTCFullYear(), base.getUTCMonth(), 1);
  calendarRef.value?.resetFocus();
}

function syncHiddenInputs(range: J3DateRangeValue = effectiveRange.value): void {
  if (hiddenStartEl.value) hiddenStartEl.value.value = range.start;
  if (hiddenEndEl.value) hiddenEndEl.value.value = range.end;
}

const liveValidation = computed(() => {
  if (isDisabled.value || props.readonly) return { valid: true as const, error: undefined as string | undefined };
  if (props.error) return { valid: false as const, error: props.error };
  const rawStart = startDraft.value ?? effectiveRange.value.start;
  const rawEnd = endDraft.value ?? effectiveRange.value.end;
  const normStart = normalizeDateInput(rawStart);
  const normEnd = normalizeDateInput(rawEnd);
  if (isRequired.value && !normStart && !normEnd) {
    const hasWhitespaceDraft =
      (rawStart.length > 0 && rawStart.trim() === "") ||
      (rawEnd.length > 0 && rawEnd.trim() === "");
    if (hasWhitespaceDraft) {
      return { valid: false as const, error: "Enter both a start and end date." };
    }
  }
  // Touch reactive disabledDates array contents so in-place mutations re-trigger validation.
  const disabledDates = Array.isArray(props.disabledDates) ? [...props.disabledDates] : props.disabledDates;
  return validateDateRange(normStart, normEnd, {
    min: props.min,
    max: props.max,
    maxSpan: props.maxSpan,
    disabledDates,
  });
});

function syncNativeValidity(): void {
  const sEl = startInputEl.value;
  const eEl = endInputEl.value;
  if (!sEl || !eEl) return;
  if (isDisabled.value || props.readonly) {
    sEl.setCustomValidity("");
    eEl.setCustomValidity("");
    return;
  }
  const msg = liveValidation.value.valid ? "" : (liveValidation.value.error ?? "Invalid date range.");
  sEl.setCustomValidity(msg);
  eEl.setCustomValidity(msg);
}

let boundForm: HTMLFormElement | null = null;
function onFormSubmitCapture(event: Event): void {
  if (!boundForm || event.target !== boundForm) return;
  if (isDisabled.value || props.readonly) return;
  if (startDraft.value !== undefined || endDraft.value !== undefined) {
    const ok = commitTyped(false);
    if (!ok) {
      event.preventDefault();
    }
  } else {
    syncHiddenInputs(effectiveRange.value);
    syncNativeValidity();
    if (!liveValidation.value.valid) {
      internalError.value = liveValidation.value.error;
      event.preventDefault();
    }
  }
}

function onFormReset(event: Event): void {
  if (!boundForm || event.target !== boundForm || event.defaultPrevented) return;
  startDraft.value = undefined;
  endDraft.value = undefined;
  internalError.value = undefined;
  pickingStart.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  void nextTick(() => syncNativeValidity());
}

function bindFormListeners(): void {
  const nextForm = formAttr.value === "" ? null : (startInputEl.value?.form ?? null);
  if (nextForm === boundForm) return;
  if (boundForm) {
    boundForm.removeEventListener("submit", onFormSubmitCapture, true);
    boundForm.removeEventListener("reset", onFormReset);
  }
  boundForm = nextForm;
  if (boundForm) {
    boundForm.addEventListener("submit", onFormSubmitCapture, true);
    boundForm.addEventListener("reset", onFormReset);
  }
}

watch(
  () => [model.value?.start, model.value?.end],
  ([nextStart, nextEnd]) => {
    const normalized = { start: nextStart ?? "", end: nextEnd ?? "" };
    if (
      pendingCommit.value &&
      pendingCommit.value.start === normalized.start &&
      pendingCommit.value.end === normalized.end
    ) {
      pendingCommit.value = null;
      return;
    }
    pendingCommit.value = null;
    startDraft.value = undefined;
    endDraft.value = undefined;
    internalError.value = undefined;
    syncHiddenInputs(normalized);
  },
);

watch(popOpen, (shown) => {
  if (!shown) {
    clearMidnightTimer();
    pickingStart.value = null;
    hoverIso.value = null;
    focusedCalendarIso.value = null;
    calendarNotice.value = "";
    calendarRef.value?.resetFocus();
    return;
  }
  scheduleMidnightRefresh();
  showInitialMonth();
});

watch(
  () => isDisabled.value || props.readonly,
  (locked) => {
    if (locked && popOpen.value) popOpen.value = false;
  },
);

watch(
  [liveValidation, formAttr],
  () => {
    bindFormListeners();
    syncNativeValidity();
  },
  { flush: "post" },
);

onMounted(() => {
  mounted.value = true;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    narrowMql = window.matchMedia("(max-width: 680px)");
    coarseMql = window.matchMedia("(pointer: coarse)");
    narrowMql.addEventListener("change", updateViewportFlags);
    coarseMql.addEventListener("change", updateViewportFlags);
    updateViewportFlags();
  }
  todayIso.value = formatIso(todayLocalCivil());
  if (popOpen.value) {
    showInitialMonth();
    scheduleMidnightRefresh();
  }
  bindFormListeners();
  syncNativeValidity();
});

onBeforeUnmount(() => {
  mounted.value = false;
  clearMidnightTimer();
  narrowMql?.removeEventListener("change", updateViewportFlags);
  coarseMql?.removeEventListener("change", updateViewportFlags);
  if (boundForm) {
    boundForm.removeEventListener("submit", onFormSubmitCapture, true);
    boundForm.removeEventListener("reset", onFormReset);
    boundForm = null;
  }
});

function commitRange(next: J3DateRangeValue): void {
  const normalized: J3DateRangeValue = { start: next.start, end: next.end };
  const seq = ++commitSeq;
  pendingCommit.value = normalized;
  startDraft.value = undefined;
  endDraft.value = undefined;
  internalError.value = undefined;
  syncHiddenInputs(normalized);
  emit("validity", true);
  model.value = normalized;
  syncNativeValidity();
  void nextTick(() => {
    if (commitSeq === seq) {
      pendingCommit.value = null;
      syncHiddenInputs(effectiveRange.value);
      syncNativeValidity();
    }
  });
}

function commitTyped(keepEditing = false): boolean {
  if (isDisabled.value || props.readonly) return true;
  if (!keepEditing) {
    editingStart.value = false;
    editingEnd.value = false;
  }
  const rawStart = startDraft.value ?? effectiveRange.value.start;
  const rawEnd = endDraft.value ?? effectiveRange.value.end;
  const normStart = normalizeDateInput(rawStart);
  const normEnd = normalizeDateInput(rawEnd);
  const hasWhitespaceRequired =
    isRequired.value &&
    !normStart &&
    !normEnd &&
    ((rawStart.length > 0 && rawStart.trim() === "") ||
      (rawEnd.length > 0 && rawEnd.trim() === ""));
  const result = hasWhitespaceRequired
    ? { valid: false, error: "Enter both a start and end date." }
    : validateDateRange(normStart, normEnd, limits.value);
  if (result.valid) {
    commitRange({ start: normStart, end: normEnd });
    liveAnnouncement.value =
      normStart && normEnd
        ? `Selected ${formatRangeSummary(normStart, normEnd)}.`
        : "Date range cleared.";
    return true;
  }
  internalError.value = result.error;
  startDraft.value = hasWhitespaceRequired ? rawStart : normStart;
  endDraft.value = hasWhitespaceRequired ? rawEnd : normEnd;
  emit("validity", false);
  liveAnnouncement.value = result.error ?? "Invalid date range.";
  syncNativeValidity();
  return false;
}

function onStartInput(event: Event): void {
  if (isDisabled.value || props.readonly) return;
  startDraft.value = (event.target as HTMLInputElement).value;
  syncNativeValidity();
}

function onEndInput(event: Event): void {
  if (isDisabled.value || props.readonly) return;
  endDraft.value = (event.target as HTMLInputElement).value;
  syncNativeValidity();
}

function onCalendarHover(iso: string | null): void {
  hoverIso.value = iso;
  if (iso) {
    previewSource.value = "hover";
    calendarNotice.value = "";
  }
}

function onCalendarFocusDay(iso: string | null): void {
  focusedCalendarIso.value = iso;
  if (iso) {
    previewSource.value = "focus";
    calendarNotice.value = "";
  }
}

function onStartFocus(): void {
  if (isDisabled.value || props.readonly) return;
  editingStart.value = true;
}

function onEndFocus(): void {
  if (isDisabled.value || props.readonly) return;
  editingEnd.value = true;
}

function onBoxFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget as Node | null;
  if (nextTarget && boxEl.value?.contains(nextTarget)) return;
  editingStart.value = false;
  editingEnd.value = false;
  if (isDisabled.value || props.readonly) return;
  if (startDraft.value !== undefined || endDraft.value !== undefined) {
    commitTyped(false);
  }
}

function onInputKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.key === "Process") return;
  if (isDisabled.value || props.readonly) return;
  if (event.key === "Enter") {
    event.preventDefault();
    commitTyped(true);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    setPopOpen(true);
  }
}

function clearRange(): void {
  if (isDisabled.value || props.readonly) return;
  pickingStart.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange({ start: "", end: "" });
  liveAnnouncement.value = "Date range cleared.";
  startInputEl.value?.focus();
}

function setPopOpen(next: boolean): void {
  if (next && (isDisabled.value || props.readonly)) return;
  popOpen.value = next;
}

function onTriggerClick(toggle: () => void): void {
  if (isDisabled.value || props.readonly) return;
  toggle();
}

function onCalendarSelect(iso: string, close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  if (!pickingStart.value) {
    pickingStart.value = iso;
    calendarNotice.value = "";
    liveAnnouncement.value = `Start date set to ${formatWordDate(iso)}. Choose an end date.`;
    return;
  }
  if (iso < pickingStart.value) {
    pickingStart.value = iso;
    calendarNotice.value = "";
    liveAnnouncement.value = `Start date set to ${formatWordDate(iso)}. Choose an end date.`;
    return;
  }
  const check = validateDateRange(pickingStart.value, iso, limits.value);
  if (!check.valid) {
    calendarNotice.value = check.error ?? "Invalid range.";
    liveAnnouncement.value = calendarNotice.value;
    return;
  }
  const committed: J3DateRangeValue = { start: pickingStart.value, end: iso };
  pickingStart.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange(committed);
  liveAnnouncement.value = `Selected ${formatRangeSummary(committed.start, committed.end)}.`;
  close();
}

function applyPreset(range: J3DateRangeValue, valid: boolean, close: () => void): void {
  if (isDisabled.value || props.readonly || !valid) return;
  pickingStart.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange(range);
  liveAnnouncement.value = `Selected ${formatRangeSummary(range.start, range.end)}.`;
  close();
}

function clearFromCalendar(close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  pickingStart.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange({ start: "", end: "" });
  liveAnnouncement.value = "Date range cleared.";
  close();
}

defineExpose({
  focus: () => startInputEl.value?.focus(),
});
</script>

<template>
  <div
    class="j3-date-range-picker"
    data-j3-cmp="J3DateRangePicker"
    :data-j3-selectable="String(selectable)"
    v-bind="rootAttrs"
  >
    <input
      v-if="resolvedStartName"
      ref="hiddenStartEl"
      type="hidden"
      :name="resolvedStartName"
      :form="formAttr"
      :value="effectiveRange.start"
      :disabled="isDisabled"
    />
    <input
      v-if="resolvedEndName"
      ref="hiddenEndEl"
      type="hidden"
      :name="resolvedEndName"
      :form="formAttr"
      :value="effectiveRange.end"
      :disabled="isDisabled"
    />

    <span v-if="inField && outerField?.labelId" :id="startHintLabelId" class="j3-date-range-picker-sr">start date</span>
    <span v-if="inField && outerField?.labelId" :id="endHintLabelId" class="j3-date-range-picker-sr">end date</span>

    <label v-if="label && !inField" :id="labelId" :for="startInputId" class="j3-date-range-picker-label">
      <span>{{ label }}</span>
      <span v-if="isRequired" class="j3-date-range-picker-required" aria-hidden="true">*</span>
    </label>

    <div
      ref="boxEl"
      class="j3-date-range-picker-box"
      :class="{
        'j3-date-range-picker-box--invalid': isInvalid,
        'j3-date-range-picker-box--disabled': isDisabled,
        'j3-date-range-picker-box--open': popOpen,
      }"
      @focusout="onBoxFocusOut"
    >
      <input
        :id="startInputId"
        ref="startInputEl"
        type="text"
        class="j3-date-range-picker-input"
        :value="startDisplay"
        :placeholder="startPlaceholder || 'Start date'"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :form="formAttr"
        :aria-label="inField && outerField?.labelId ? undefined : (label ? `${label} start date` : 'Start date')"
        :aria-labelledby="inField && outerField?.labelId ? `${outerField.labelId} ${startHintLabelId}` : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="isInvalid ? 'true' : undefined"
        autocomplete="off"
        enterkeyhint="done"
        @input="onStartInput"
        @focus="onStartFocus"
        @keydown="onInputKeydown"
      />
      <span class="j3-date-range-picker-sep" aria-hidden="true">–</span>
      <input
        :id="endInputId"
        ref="endInputEl"
        type="text"
        class="j3-date-range-picker-input"
        :value="endDisplay"
        :placeholder="endPlaceholder || 'End date'"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :form="formAttr"
        :aria-label="inField && outerField?.labelId ? undefined : (label ? `${label} end date` : 'End date')"
        :aria-labelledby="inField && outerField?.labelId ? `${outerField.labelId} ${endHintLabelId}` : undefined"
        :aria-describedby="describedBy"
        :aria-invalid="isInvalid ? 'true' : undefined"
        autocomplete="off"
        enterkeyhint="done"
        @input="onEndInput"
        @focus="onEndFocus"
        @keydown="onInputKeydown"
      />
      <button
        v-if="hasValue && !isDisabled && !readonly"
        type="button"
        class="j3-date-range-picker-clear"
        :aria-label="label ? `Clear ${label}` : 'Clear date range'"
        @click="clearRange"
      >
        <span aria-hidden="true">×</span>
      </button>
      <J3Popover
        class="j3-date-range-picker-popup"
        label="Date range calendar"
        :open="popOpen"
        :disabled="isDisabled || readonly"
        :selectable="selectable"
        @update:open="setPopOpen"
      >
        <template #trigger="{ toggle, open: isPopOpen }">
          <button
            type="button"
            class="j3-date-range-picker-trigger"
            aria-label="Choose date range"
            :aria-expanded="isPopOpen ? 'true' : 'false'"
            :aria-controls="isPopOpen ? dialogId : undefined"
            aria-haspopup="dialog"
            :disabled="isDisabled || readonly"
            @click="onTriggerClick(toggle)"
          >
            <span class="j3-date-range-picker-end" aria-hidden="true">
              <svg
                class="j3-date-range-picker-chevron"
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
        </template>

        <template #default="{ close }">
          <div
            :id="dialogId"
            role="dialog"
            aria-label="Date range calendar"
            class="j3-date-range-picker-dialog"
            v-bind="{ 'data-months': monthCount }"
          >
            <div class="j3-date-range-picker-body">
              <div
                v-if="resolvedPresets.length > 0"
                class="j3-date-range-picker-presets"
                role="group"
                aria-label="Quick picks"
              >
                <button
                  v-for="preset in resolvedPresets"
                  :key="preset.label"
                  type="button"
                  class="j3-date-range-picker-preset"
                  :disabled="!preset.valid"
                  :aria-pressed="preset.active ? 'true' : 'false'"
                  @click="applyPreset(preset.range, preset.valid, close)"
                >{{ preset.label }}</button>
              </div>

              <div class="j3-date-range-picker-main">
                <J3CalendarGrid
                  ref="calendarRef"
                  mode="range"
                  :months="monthCount"
                  :view-month="viewMonth"
                  :min="min"
                  :max="max"
                  :disabled-dates="disabledDates"
                  :range-start="previewState.start"
                  :range-end="previewState.end"
                  :is-preview="previewState.isPreview"
                  :preview-invalid="previewState.invalid"
                  :today-iso="todayIso"
                  :show-jump="true"
                  @update:view-month="viewMonth = $event"
                  @select="onCalendarSelect($event, close)"
                  @hover="onCalendarHover"
                  @focus-day="onCalendarFocusDay"
                />
                <div class="j3-date-range-picker-footer">
                  <div class="j3-date-range-picker-summary">
                    <span class="j3-date-range-picker-summary-text">{{ summaryText }}</span>
                    <span
                      v-if="calendarHintText"
                      class="j3-date-range-picker-hint"
                      :class="{ 'j3-date-range-picker-hint--error': Boolean(calendarNotice || previewState.invalid) }"
                    >{{ calendarHintText }}</span>
                  </div>
                  <div class="j3-date-range-picker-actions">
                    <J3Button variant="tertiary" @click="clearFromCalendar(close)">Clear</J3Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </J3Popover>
    </div>

    <div v-if="showOwnError" :id="errorId" class="j3-date-range-picker-error" role="alert">
      <span class="j3-date-range-picker-error-glyph" aria-hidden="true">×</span>
      <span>{{ effectiveError }}</span>
    </div>

    <span class="j3-date-range-picker-sr" aria-live="polite" aria-atomic="true">{{ liveAnnouncement }}</span>
  </div>
</template>
