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
  monthPickerDefaults,
  type J3MonthPickerEvents,
  type J3MonthPickerMode,
  type J3MonthPickerRuntimeProps,
  type J3MonthPickerValue,
  type J3MonthSpan,
} from "../metadata/month-picker";
import { MAX_YEAR, MIN_YEAR, MONTHS, pad } from "../primitives/date-calendar";
import {
  currentLocalMonthIso,
  defaultMonthPresets,
  enabledMonthsBetween,
  isMonthDisabled,
  isSpanObject,
  LAST_MONTH,
  monthFullSummary,
  monthIndex,
  monthIso,
  monthLabel,
  monthsBetween,
  monthSummary,
  monthYear,
  monthYearBounds,
  normalizeMonthSelection,
  validateMonthSpan,
  validateMonthValue,
  yearStart,
} from "../primitives/month-calendar";
import { useField, useFieldsetDisabled } from "../primitives/field";
import { popupPlacementAnchorKey } from "../primitives/popup";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";

export type {
  J3MonthPickerEvents,
  J3MonthPickerMethods,
  J3MonthPickerProps,
  J3MonthPickerValue,
  J3MonthPreset,
  J3MonthSpan,
} from "../metadata/month-picker";

defineOptions({ name: "J3MonthPicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3MonthPickerRuntimeProps>(), monthPickerDefaults);
const emit = defineEmits<J3MonthPickerEvents<J3MonthPickerMode>>();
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
const triggerId = computed(() => outerField?.value?.id ?? `${uid}-trigger`);
const labelId = computed(() => outerField?.value?.labelId ?? `${uid}-label`);
const valueId = `${uid}-value`;
const summarySrId = `${uid}-summary`;
const errorId = `${uid}-error`;
const dialogId = `${uid}-dialog`;
const yearHeadingId = `${uid}-year`;

const baseFormName = computed(() => (typeof attrs.name === "string" && attrs.name ? attrs.name : undefined));
const resolvedStartName = computed(() => props.startName || (baseFormName.value ? `${baseFormName.value}-start` : undefined));
const resolvedEndName = computed(() => props.endName || (baseFormName.value ? `${baseFormName.value}-end` : undefined));
const formAttr = computed(() => (typeof attrs.form === "string" ? attrs.form : undefined));

const boxEl = useTemplateRef<HTMLDivElement>("boxEl");
const triggerEl = useTemplateRef<HTMLButtonElement>("triggerEl");
const dialogEl = useTemplateRef<HTMLDivElement>("dialogEl");
const yearJumpBtnEl = useTemplateRef<HTMLButtonElement>("yearJumpBtnEl");

provide(popupPlacementAnchorKey, () => boxEl.value);

const specimen = inject<boolean>("j3-specimen", false);
const mounted = ref(false);
const popOpen = ref(specimen);

const model = useModel(props, "modelValue");
const pendingCommit = ref<J3MonthPickerValue | undefined>(undefined);
let commitSeq = 0;

const effectiveValue = computed<J3MonthPickerValue | undefined>(() =>
  pendingCommit.value !== undefined ? pendingCommit.value : model.value,
);

const selectedIndices = computed(() => normalizeMonthSelection(effectiveValue.value, props.mode));
const selectedSet = computed(() => new Set(selectedIndices.value));
const selectedIsos = computed(() => selectedIndices.value.map(monthIso));
const hasValue = computed(() => selectedIndices.value.length > 0);

const spanValues = computed<J3MonthSpan>(() => {
  if (props.mode !== "span") return { start: "", end: "" };
  if (isSpanObject(effectiveValue.value)) {
    return {
      start: typeof effectiveValue.value.start === "string" ? effectiveValue.value.start : "",
      end: typeof effectiveValue.value.end === "string" ? effectiveValue.value.end : "",
    };
  }
  return { start: "", end: "" };
});

function deterministicFallbackIndex(): number {
  if (selectedIndices.value.length > 0) return selectedIndices.value[0]!;
  const minIdx = props.min ? monthIndex(props.min) : -1;
  if (minIdx >= 0) return minIdx;
  const maxIdx = props.max ? monthIndex(props.max) : -1;
  if (maxIdx >= 0) return maxIdx;
  return monthIndex("2026-12");
}

const initialIndex = deterministicFallbackIndex();
const currentMonthIso = ref(monthIso(initialIndex));
const displayedYear = ref(monthYear(initialIndex));
const focusedIndex = ref(initialIndex);

const yearJumpOpen = ref(false);
const yearJumpStart = ref(Math.max(MIN_YEAR, Math.floor((displayedYear.value - 1) / 12) * 12 + 1));

const spanDraftStart = ref<number | null>(null);
const hoverIndex = ref<number | null>(null);
const previewSource = ref<"hover" | "focus" | null>(null);
const anchorIndex = ref<number | null>(null);
const shiftBaseSelection = ref<Set<number> | null>(null);

const internalError = ref<string | undefined>(undefined);
const dialogNotice = ref<string>("");
const liveAnnouncement = ref<string>("");

const yearBounds = computed(() => monthYearBounds(props.min, props.max));

const limits = computed(() => ({
  min: props.min,
  max: props.max,
  disabledMonths: Array.isArray(props.disabledMonths) ? [...props.disabledMonths] : props.disabledMonths,
}));

const liveValidation = computed(() => {
  if (isDisabled.value) return { valid: true as const, error: undefined as string | undefined };
  if (props.error) return { valid: false as const, error: props.error };
  if (isRequired.value && !hasValue.value) {
    return { valid: false as const, error: "Choose at least one month." };
  }
  return validateMonthValue(effectiveValue.value, props.mode, limits.value);
});

const effectiveError = computed(() => props.error || internalError.value);
const isInvalid = computed(() => Boolean(effectiveError.value || outerField?.value?.invalid));
const showOwnError = computed(() => Boolean(effectiveError.value && (!inField.value || !outerField?.value?.invalid)));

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

const placeholderText = computed(
  () =>
    props.placeholder ||
    (props.mode === "single" ? "Select month" : props.mode === "span" ? "Select month span" : "Select months"),
);

const displaySummary = computed(() => monthSummary(selectedIndices.value, props.mode === "span"));
const fullSpokenSummary = computed(() => monthFullSummary(selectedIndices.value, props.mode === "span"));

const callerAriaLabel = computed(() => (typeof attrs["aria-label"] === "string" && attrs["aria-label"] ? attrs["aria-label"] : undefined));
const callerAriaLabelledBy = computed(() => (typeof attrs["aria-labelledby"] === "string" && attrs["aria-labelledby"] ? attrs["aria-labelledby"] : undefined));
const callerAriaDescribedBy = computed(() => (typeof attrs["aria-describedby"] === "string" && attrs["aria-describedby"] ? attrs["aria-describedby"] : undefined));

const triggerLabelledBy = computed(() => {
  if (inField.value && outerField?.value?.labelId) return `${outerField.value.labelId} ${valueId}`;
  if (props.label) return `${labelId.value} ${valueId}`;
  if (callerAriaLabelledBy.value) return `${callerAriaLabelledBy.value} ${valueId}`;
  return undefined;
});

const describedBy = computed(() => {
  const parts: string[] = [];
  if (outerField?.value?.describedBy) parts.push(outerField.value.describedBy);
  if (callerAriaDescribedBy.value) parts.push(callerAriaDescribedBy.value);
  if (hasValue.value) parts.push(summarySrId);
  if (showOwnError.value) parts.push(errorId);
  return parts.length ? parts.join(" ") : undefined;
});

const spanPreview = computed(() => {
  if (props.mode !== "span" || spanDraftStart.value === null) {
    return {
      start: selectedIndices.value.length ? selectedIndices.value[0]! : -1,
      end: selectedIndices.value.length ? selectedIndices.value[selectedIndices.value.length - 1]! : -1,
      isPreview: false,
      invalid: false,
      error: undefined as string | undefined,
    };
  }
  const candidate =
    previewSource.value === "focus"
      ? focusedIndex.value
      : (hoverIndex.value ?? focusedIndex.value);
  if (candidate >= spanDraftStart.value) {
    const check = validateMonthSpan(monthIso(spanDraftStart.value), monthIso(candidate), limits.value);
    return {
      start: spanDraftStart.value,
      end: candidate,
      isPreview: true,
      invalid: !check.valid,
      error: check.error,
    };
  }
  return {
    start: spanDraftStart.value,
    end: -1,
    isPreview: true,
    invalid: false,
    error: undefined as string | undefined,
  };
});

const dialogSummaryText = computed(() => {
  if (props.mode === "span" && spanDraftStart.value !== null) {
    if (spanPreview.value.end > spanPreview.value.start) {
      return monthSummary(monthsBetween(spanPreview.value.start, spanPreview.value.end), true);
    }
    return `Start: ${monthLabel(spanDraftStart.value)} — Choose end month`;
  }
  return displaySummary.value || "No months selected";
});

const dialogHintText = computed(() => {
  if (dialogNotice.value) return dialogNotice.value;
  if (spanPreview.value.invalid && spanPreview.value.error) return spanPreview.value.error;
  return "";
});

const monthCells = computed(() => {
  const start = yearStart(displayedYear.value);
  const { min, max, disabledMonths } = limits.value;
  const activeSpan = props.mode === "span" ? spanPreview.value : null;
  const sel = selectedIndices.value;
  const contiguousMulti =
    props.mode === "multiple" && sel.length > 2 && sel[sel.length - 1]! - sel[0]! + 1 === sel.length;

  return MONTHS.map((shortLabel, offset) => {
    const idx = start + offset;
    const iso = monthIso(idx);
    const disabled = isMonthDisabled(idx, min, max, disabledMonths);
    const isSpanStart =
      props.mode === "span"
        ? activeSpan !== null && activeSpan.start === idx && (activeSpan.end >= 0 || activeSpan.isPreview)
        : contiguousMulti && idx === sel[0];
    const isSpanEnd =
      props.mode === "span"
        ? activeSpan !== null && activeSpan.end === idx && activeSpan.start >= 0
        : contiguousMulti && idx === sel[sel.length - 1];
    const inSpan =
      props.mode === "span" &&
      activeSpan !== null &&
      !activeSpan.isPreview &&
      activeSpan.start >= 0 &&
      activeSpan.end >= 0 &&
      idx > activeSpan.start &&
      idx < activeSpan.end;
    const selected =
      props.mode === "span"
        ? spanDraftStart.value !== null
          ? idx === spanDraftStart.value
          : isSpanStart || isSpanEnd
        : selectedSet.value.has(idx);
    const inPreview =
      props.mode === "span" &&
      activeSpan !== null &&
      activeSpan.isPreview &&
      activeSpan.start >= 0 &&
      activeSpan.end >= 0 &&
      idx >= activeSpan.start &&
      idx <= activeSpan.end;
    return {
      index: idx,
      iso,
      shortLabel,
      ariaLabel: monthLabel(idx, false),
      fullLabel: monthLabel(idx, true),
      disabled,
      selected,
      isCurrent: mounted.value && iso === currentMonthIso.value,
      isSpanStart,
      isSpanEnd,
      inSpan,
      inPreview,
      invalidPreview: inPreview && Boolean(activeSpan?.invalid),
    };
  });
});

const rovingIndex = computed(() => {
  const cells = monthCells.value;
  if (cells.some((c) => c.index === focusedIndex.value && !c.disabled)) return focusedIndex.value;
  const firstSelected = cells.find((c) => c.selected && !c.disabled);
  if (firstSelected) return firstSelected.index;
  const currentCell = cells.find((c) => c.isCurrent && !c.disabled);
  if (currentCell) return currentCell.index;
  const firstEnabled = cells.find((c) => !c.disabled);
  return firstEnabled ? firstEnabled.index : cells[0]!.index;
});

const yearJumpYears = computed(() => {
  const out: { year: number; disabled: boolean; current: boolean }[] = [];
  const start = Math.max(MIN_YEAR, Math.min(MAX_YEAR - 11, yearJumpStart.value));
  for (let i = 0; i < 12; i += 1) {
    const year = start + i;
    const yearDisabled = year < yearBounds.value.minYear || year > yearBounds.value.maxYear;
    out.push({
      year,
      disabled: yearDisabled,
      current: year === displayedYear.value,
    });
  }
  return out;
});

function resolvePresetValue(raw: J3MonthPickerValue): { value: J3MonthPickerValue; valid: boolean; indices: number[] } {
  const { min, max, disabledMonths } = limits.value;
  if (props.mode === "single") {
    const str = typeof raw === "string" ? raw : Array.isArray(raw) ? (raw[raw.length - 1] ?? "") : isSpanObject(raw) ? raw.end : "";
    const idx = monthIndex(str);
    const valid = idx >= 0 && !isMonthDisabled(idx, min, max, disabledMonths);
    return { value: valid ? monthIso(idx) : "", valid, indices: valid ? [idx] : [] };
  }
  if (props.mode === "span") {
    let start = "";
    let end = "";
    if (isSpanObject(raw)) {
      start = raw.start;
      end = raw.end;
    } else if (Array.isArray(raw) && raw.length > 0) {
      const sorted = normalizeMonthSelection(raw, "multiple");
      if (sorted.length > 0) {
        start = monthIso(sorted[0]!);
        end = monthIso(sorted[sorted.length - 1]!);
      }
    } else if (typeof raw === "string" && raw) {
      start = raw;
      end = raw;
    }
    const check = validateMonthSpan(start, end, limits.value);
    const valid = Boolean(start && end) && check.valid;
    const indices = valid ? monthsBetween(monthIndex(start), monthIndex(end)) : [];
    return { value: { start, end }, valid, indices };
  }
  // multiple mode: filter to enabled months; valid if at least one enabled month remains
  let candidateIndices: number[] = [];
  if (Array.isArray(raw)) {
    candidateIndices = normalizeMonthSelection(raw, "multiple");
  } else if (isSpanObject(raw)) {
    candidateIndices = normalizeMonthSelection(raw, "span");
  } else if (typeof raw === "string") {
    candidateIndices = normalizeMonthSelection(raw, "single");
  }
  const enabled = candidateIndices.filter((idx) => !isMonthDisabled(idx, min, max, disabledMonths));
  return {
    value: enabled.map(monthIso),
    valid: enabled.length > 0,
    indices: enabled,
  };
}

const resolvedPresets = computed(() => {
  if (props.presets === false) return [];
  const list = props.presets !== undefined ? props.presets : defaultMonthPresets(props.mode);
  const baseMonth = currentMonthIso.value;
  return list.map((preset) => {
    const raw = typeof preset.value === "function" ? preset.value(baseMonth) : preset.value;
    const resolved = resolvePresetValue(raw);
    const active =
      resolved.valid &&
      resolved.indices.length === selectedIndices.value.length &&
      resolved.indices.every((idx, i) => idx === selectedIndices.value[i]);
    return {
      label: preset.label,
      value: resolved.value,
      valid: resolved.valid,
      indices: resolved.indices,
      active,
    };
  });
});

function emptyValueForMode(): J3MonthPickerValue {
  if (props.mode === "single") return "";
  if (props.mode === "span") return { start: "", end: "" };
  return [];
}

function commitValue(next: J3MonthPickerValue): void {
  const seq = ++commitSeq;
  pendingCommit.value = next;
  internalError.value = undefined;
  dialogNotice.value = "";
  emit("validity", true);
  model.value = next;
  void nextTick(() => {
    if (commitSeq === seq) {
      pendingCommit.value = undefined;
    }
  });
}

function focusMonthCell(idx: number): void {
  focusedIndex.value = idx;
  displayedYear.value = monthYear(idx);
  void nextTick(() => {
    const iso = monthIso(idx);
    dialogEl.value?.querySelector<HTMLButtonElement>(`button.j3-month-picker-cell[data-month="${iso}"]`)?.focus();
  });
}

function findNextEnabled(from: number, step: number): number | null {
  const { min, max, disabledMonths } = limits.value;
  const parsedMin = min ? monthIndex(min) : -1;
  const parsedMax = max ? monthIndex(max) : -1;
  const minIdx = parsedMin >= 0 ? Math.max(0, parsedMin) : 0;
  const maxIdx = parsedMax >= 0 ? Math.min(LAST_MONTH, parsedMax) : LAST_MONTH;
  const MAX_PROBE = 240;
  let candidate = from + step;
  if (candidate < minIdx || candidate > maxIdx) {
    // Clamp toward bound and search inward for an enabled month.
    const clamped = Math.max(minIdx, Math.min(maxIdx, candidate));
    if (!isMonthDisabled(clamped, min, max, disabledMonths)) return clamped;
    const dir = step > 0 ? -1 : 1;
    for (let i = clamped + dir, steps = 0; i >= minIdx && i <= maxIdx && steps < MAX_PROBE; i += dir, steps += 1) {
      if (!isMonthDisabled(i, min, max, disabledMonths)) return i;
    }
    return null;
  }
  const dir = step > 0 ? 1 : -1;
  let steps = 0;
  while (candidate >= minIdx && candidate <= maxIdx && steps < MAX_PROBE) {
    if (!isMonthDisabled(candidate, min, max, disabledMonths)) return candidate;
    candidate += dir;
    steps += 1;
  }
  return null;
}

function applyShiftInterval(target: number): void {
  if (props.mode !== "multiple") return;
  const anchor = anchorIndex.value ?? focusedIndex.value;
  if (anchorIndex.value === null) {
    anchorIndex.value = anchor;
    shiftBaseSelection.value = new Set(selectedIndices.value);
  }
  const base = new Set(shiftBaseSelection.value ?? selectedIndices.value);
  const { min, max, disabledMonths } = limits.value;
  const interval = enabledMonthsBetween(anchor, target, min, max, disabledMonths);
  for (const idx of interval) base.add(idx);
  const sorted = Array.from(base).sort((a, b) => a - b);
  commitValue(sorted.map(monthIso));
  liveAnnouncement.value = sorted.length
    ? `Selected ${monthSummary(sorted, false)}.`
    : "Selection cleared.";
}

function onMonthSelect(idx: number, event: MouseEvent | KeyboardEvent, close: () => void): void {
  if (isDisabled.value) return;
  const { min, max, disabledMonths } = limits.value;
  if (isMonthDisabled(idx, min, max, disabledMonths)) return;

  focusedIndex.value = idx;
  dialogNotice.value = "";

  if (props.mode === "single") {
    const iso = monthIso(idx);
    commitValue(iso);
    liveAnnouncement.value = `Selected ${monthLabel(idx, true)}.`;
    close();
    return;
  }

  if (props.mode === "span") {
    if (spanDraftStart.value === null || idx < spanDraftStart.value) {
      spanDraftStart.value = idx;
      liveAnnouncement.value = `Start month set to ${monthLabel(idx, true)}. Choose an end month.`;
      return;
    }
    const startIso = monthIso(spanDraftStart.value);
    const endIso = monthIso(idx);
    const check = validateMonthSpan(startIso, endIso, limits.value);
    if (!check.valid) {
      dialogNotice.value = check.error ?? "Selected span includes unavailable months.";
      liveAnnouncement.value = dialogNotice.value;
      return;
    }
    spanDraftStart.value = null;
    hoverIndex.value = null;
    commitValue({ start: startIso, end: endIso });
    liveAnnouncement.value = `Selected ${monthFullSummary(monthsBetween(monthIndex(startIso), idx), true)}.`;
    close();
    return;
  }

  // Multiple mode
  if (event.shiftKey && anchorIndex.value !== null) {
    applyShiftInterval(idx);
    return;
  }

  const next = new Set(selectedIndices.value);
  const adding = !next.has(idx);
  if (adding) next.add(idx);
  else next.delete(idx);
  anchorIndex.value = idx;
  shiftBaseSelection.value = new Set(next);
  const sorted = Array.from(next).sort((a, b) => a - b);
  commitValue(sorted.map(monthIso));
  liveAnnouncement.value = adding
    ? `Added ${monthLabel(idx, true)}. ${sorted.length} selected.`
    : `Removed ${monthLabel(idx, true)}. ${sorted.length} selected.`;
}

function onCellKeydown(idx: number, event: KeyboardEvent, close: () => void): void {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    onMonthSelect(idx, event, close);
    return;
  }

  let nextIdx: number | null = null;
  const { min, max, disabledMonths } = limits.value;

  if (event.key === "ArrowLeft") nextIdx = findNextEnabled(idx, -1);
  else if (event.key === "ArrowRight") nextIdx = findNextEnabled(idx, 1);
  else if (event.key === "ArrowUp") nextIdx = findNextEnabled(idx, -3);
  else if (event.key === "ArrowDown") nextIdx = findNextEnabled(idx, 3);
  else if (event.key === "PageUp") nextIdx = findNextEnabled(idx, -12);
  else if (event.key === "PageDown") nextIdx = findNextEnabled(idx, 12);
  else if (event.key === "Home") {
    const start = yearStart(displayedYear.value);
    for (let i = start; i < start + 12; i += 1) {
      if (!isMonthDisabled(i, min, max, disabledMonths)) {
        nextIdx = i;
        break;
      }
    }
  } else if (event.key === "End") {
    const end = yearStart(displayedYear.value) + 11;
    for (let i = end; i >= end - 11; i -= 1) {
      if (!isMonthDisabled(i, min, max, disabledMonths)) {
        nextIdx = i;
        break;
      }
    }
  } else {
    return;
  }

  event.preventDefault();
  if (nextIdx === null) return;

  if (event.shiftKey && props.mode === "multiple") {
    if (anchorIndex.value === null) {
      anchorIndex.value = idx;
      shiftBaseSelection.value = new Set(selectedIndices.value);
    }
    focusMonthCell(nextIdx);
    applyShiftInterval(nextIdx);
    return;
  }

  previewSource.value = "focus";
  focusMonthCell(nextIdx);
}

function onDialogKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && yearJumpOpen.value) {
    event.preventDefault();
    event.stopPropagation();
    yearJumpOpen.value = false;
    void nextTick(() => yearJumpBtnEl.value?.focus());
  }
}

function shiftYear(delta: number): void {
  const nextYear = Math.max(yearBounds.value.minYear, Math.min(yearBounds.value.maxYear, displayedYear.value + delta));
  if (nextYear === displayedYear.value) return;
  displayedYear.value = nextYear;
  const target = yearStart(nextYear) + (focusedIndex.value % 12);
  const { min, max, disabledMonths } = limits.value;
  if (!isMonthDisabled(target, min, max, disabledMonths)) {
    focusedIndex.value = target;
  } else {
    const firstEnabled = enabledMonthsBetween(yearStart(nextYear), yearStart(nextYear) + 11, min, max, disabledMonths)[0];
    if (firstEnabled !== undefined) focusedIndex.value = firstEnabled;
  }
}

function toggleYearJump(): void {
  yearJumpOpen.value = !yearJumpOpen.value;
  if (yearJumpOpen.value) {
    yearJumpStart.value = Math.max(MIN_YEAR, Math.min(MAX_YEAR - 11, Math.floor((displayedYear.value - 1) / 12) * 12 + 1));
  }
}

function shiftYearJumpPage(delta: number): void {
  const next = yearJumpStart.value + delta * 12;
  yearJumpStart.value = Math.max(MIN_YEAR, Math.min(MAX_YEAR - 11, next));
}

function selectJumpYear(year: number): void {
  if (year < yearBounds.value.minYear || year > yearBounds.value.maxYear) return;
  displayedYear.value = year;
  yearJumpOpen.value = false;
  const target = yearStart(year) + (focusedIndex.value % 12);
  const { min, max, disabledMonths } = limits.value;
  const fallback = enabledMonthsBetween(yearStart(year), yearStart(year) + 11, min, max, disabledMonths)[0] ?? yearStart(year);
  focusMonthCell(isMonthDisabled(target, min, max, disabledMonths) ? fallback : target);
}

function applyPreset(preset: { label: string; value: J3MonthPickerValue; valid: boolean; indices: number[] }, close: () => void): void {
  if (isDisabled.value || !preset.valid) return;
  spanDraftStart.value = null;
  hoverIndex.value = null;
  anchorIndex.value = preset.indices.length ? preset.indices[preset.indices.length - 1]! : null;
  shiftBaseSelection.value = new Set(preset.indices);
  commitValue(preset.value);
  if (preset.indices.length) {
    displayedYear.value = monthYear(preset.indices[preset.indices.length - 1]!);
    focusedIndex.value = preset.indices[preset.indices.length - 1]!;
  }
  liveAnnouncement.value = `Selected ${preset.label}.`;
  if (props.mode !== "multiple") {
    close();
  }
}

function clearSelection(): void {
  if (isDisabled.value) return;
  spanDraftStart.value = null;
  hoverIndex.value = null;
  anchorIndex.value = null;
  shiftBaseSelection.value = null;
  commitValue(emptyValueForMode());
  liveAnnouncement.value = "Selection cleared.";
  triggerEl.value?.focus();
}

function clearFromDialog(close: () => void): void {
  if (isDisabled.value) return;
  spanDraftStart.value = null;
  hoverIndex.value = null;
  anchorIndex.value = null;
  shiftBaseSelection.value = null;
  commitValue(emptyValueForMode());
  liveAnnouncement.value = "Selection cleared.";
  if (props.mode !== "multiple") {
    close();
  }
}

function setPopOpen(next: boolean): void {
  if (next && isDisabled.value) return;
  popOpen.value = next;
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (isDisabled.value) return;
  if (event.key === "ArrowDown" && !popOpen.value) {
    event.preventDefault();
    setPopOpen(true);
  }
}

function initOpenState(): void {
  if (mounted.value) {
    currentMonthIso.value = currentLocalMonthIso();
  }
  const currentIdx = monthIndex(currentMonthIso.value);
  const baseIdx =
    selectedIndices.value.length > 0
      ? selectedIndices.value[0]!
      : currentIdx >= 0
        ? currentIdx
        : deterministicFallbackIndex();
  const clampedYear = Math.max(yearBounds.value.minYear, Math.min(yearBounds.value.maxYear, monthYear(baseIdx)));
  displayedYear.value = clampedYear;
  const candidate = monthYear(baseIdx) === clampedYear ? baseIdx : yearStart(clampedYear);
  const { min, max, disabledMonths } = limits.value;
  if (!isMonthDisabled(candidate, min, max, disabledMonths)) {
    focusedIndex.value = candidate;
  } else {
    const firstEnabled = enabledMonthsBetween(yearStart(clampedYear), yearStart(clampedYear) + 11, min, max, disabledMonths)[0];
    focusedIndex.value = firstEnabled ?? yearStart(clampedYear);
  }
  yearJumpOpen.value = false;
  spanDraftStart.value = null;
  hoverIndex.value = null;
  dialogNotice.value = "";
  anchorIndex.value = null;
  shiftBaseSelection.value = null;
}

watch(popOpen, (shown) => {
  if (!shown) {
    yearJumpOpen.value = false;
    spanDraftStart.value = null;
    hoverIndex.value = null;
    dialogNotice.value = "";
    anchorIndex.value = null;
    shiftBaseSelection.value = null;
    return;
  }
  initOpenState();
  if (!specimen) {
    void nextTick(() => {
      const iso = monthIso(rovingIndex.value);
      dialogEl.value?.querySelector<HTMLButtonElement>(`button.j3-month-picker-cell[data-month="${iso}"]`)?.focus();
    });
  }
});

watch(isDisabled, (locked) => {
  if (locked && popOpen.value) popOpen.value = false;
});

watch(
  () => [props.modelValue, props.mode],
  () => {
    pendingCommit.value = undefined;
    internalError.value = undefined;
  },
);

let boundForm: HTMLFormElement | null = null;
function onFormSubmitCapture(event: Event): void {
  if (!boundForm || event.target !== boundForm || isDisabled.value) return;
  if (!liveValidation.value.valid) {
    internalError.value = liveValidation.value.error;
    emit("validity", false);
    event.preventDefault();
  }
}

function onFormReset(event: Event): void {
  if (!boundForm || event.target !== boundForm || event.defaultPrevented) return;
  internalError.value = undefined;
  spanDraftStart.value = null;
  hoverIndex.value = null;
  anchorIndex.value = null;
  shiftBaseSelection.value = null;
  dialogNotice.value = "";
}

function bindFormListeners(): void {
  const nextForm =
    formAttr.value === ""
      ? null
      : formAttr.value
        ? (typeof document !== "undefined" ? (document.getElementById(formAttr.value) as HTMLFormElement | null) : null)
        : (triggerEl.value?.form ?? null);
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

watch(formAttr, () => bindFormListeners(), { flush: "post" });

onMounted(() => {
  mounted.value = true;
  currentMonthIso.value = currentLocalMonthIso();
  if (popOpen.value) {
    initOpenState();
  }
  bindFormListeners();
});

onBeforeUnmount(() => {
  mounted.value = false;
  if (boundForm) {
    boundForm.removeEventListener("submit", onFormSubmitCapture, true);
    boundForm.removeEventListener("reset", onFormReset);
    boundForm = null;
  }
});

defineExpose({
  focus: () => triggerEl.value?.focus(),
});
</script>

<template>
  <div
    class="j3-month-picker"
    data-j3-cmp="J3MonthPicker"
    :data-j3-selectable="String(selectable)"
    v-bind="{ ...rootAttrs, 'data-j3-mode': mode }"
  >
    <template v-if="mode === 'multiple' && baseFormName">
      <input
        v-for="iso in selectedIsos"
        :key="iso"
        type="hidden"
        :name="baseFormName"
        :form="formAttr"
        :value="iso"
        :disabled="isDisabled"
      />
    </template>
    <input
      v-else-if="mode === 'single' && baseFormName"
      type="hidden"
      :name="baseFormName"
      :form="formAttr"
      :value="selectedIsos[0] ?? ''"
      :disabled="isDisabled"
    />
    <template v-else-if="mode === 'span'">
      <input
        v-if="resolvedStartName"
        type="hidden"
        :name="resolvedStartName"
        :form="formAttr"
        :value="spanValues.start"
        :disabled="isDisabled"
      />
      <input
        v-if="resolvedEndName"
        type="hidden"
        :name="resolvedEndName"
        :form="formAttr"
        :value="spanValues.end"
        :disabled="isDisabled"
      />
    </template>

    <label v-if="label && !inField" :id="labelId" :for="triggerId" class="j3-month-picker-label">
      <span>{{ label }}</span>
      <span v-if="isRequired" class="j3-month-picker-required" aria-hidden="true">*</span>
    </label>

    <span :id="summarySrId" class="j3-month-picker-sr">
      {{ hasValue ? `Selected: ${fullSpokenSummary}` : "" }}
    </span>

    <div
      ref="boxEl"
      class="j3-month-picker-box"
      :class="{
        'j3-month-picker-box--invalid': isInvalid,
        'j3-month-picker-box--disabled': isDisabled,
        'j3-month-picker-box--open': popOpen,
      }"
    >
      <J3Popover
        class="j3-month-picker-popup"
        label="Month picker"
        :open="popOpen"
        :disabled="isDisabled"
        :selectable="selectable"
        @update:open="setPopOpen"
      >
        <template #trigger="{ toggle, open: isPopOpen }">
          <button
            :id="triggerId"
            ref="triggerEl"
            type="button"
            class="j3-month-picker-trigger"
            :disabled="isDisabled"
            :form="formAttr"
            :aria-labelledby="triggerLabelledBy"
            :aria-label="triggerLabelledBy ? undefined : callerAriaLabel"
            :aria-describedby="describedBy"
            :aria-invalid="isInvalid ? 'true' : undefined"
            :aria-expanded="isPopOpen ? 'true' : 'false'"
            :aria-controls="isPopOpen ? dialogId : undefined"
            aria-haspopup="dialog"
            @click="toggle"
            @keydown="onTriggerKeydown"
          >
            <span
              :id="valueId"
              class="j3-month-picker-value"
              :class="{ 'j3-month-picker-value--placeholder': !hasValue }"
            >
              {{ displaySummary || placeholderText }}
            </span>
            <span class="j3-month-picker-end" aria-hidden="true">
              <svg
                class="j3-month-picker-chevron"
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
            ref="dialogEl"
            role="dialog"
            aria-label="Month picker"
            class="j3-month-picker-dialog"
            @keydown="onDialogKeydown"
          >
            <div v-if="resolvedPresets.length > 0" class="j3-month-picker-presets" role="group" aria-label="Quick picks">
              <button
                v-for="preset in resolvedPresets"
                :key="preset.label"
                type="button"
                class="j3-month-picker-preset"
                :disabled="!preset.valid"
                :aria-pressed="preset.active ? 'true' : 'false'"
                @click="applyPreset(preset, close)"
              >
                {{ preset.label }}
              </button>
            </div>

            <div class="j3-month-picker-head">
              <button
                type="button"
                class="j3-month-picker-nav"
                aria-label="Previous year"
                :disabled="displayedYear <= yearBounds.minYear"
                @click="shiftYear(-1)"
              >
                <span aria-hidden="true">‹</span>
              </button>
              <button
                :id="yearHeadingId"
                ref="yearJumpBtnEl"
                type="button"
                class="j3-month-picker-year-btn"
                :aria-expanded="yearJumpOpen ? 'true' : 'false'"
                :aria-label="`Year ${pad(displayedYear, 4)}, choose another year`"
                @click="toggleYearJump"
              >
                {{ pad(displayedYear, 4) }}
              </button>
              <button
                type="button"
                class="j3-month-picker-nav"
                aria-label="Next year"
                :disabled="displayedYear >= yearBounds.maxYear"
                @click="shiftYear(1)"
              >
                <span aria-hidden="true">›</span>
              </button>
            </div>

            <div v-if="yearJumpOpen" class="j3-month-picker-jump" role="group" aria-label="Choose year">
              <div class="j3-month-picker-jump-bar">
                <button
                  type="button"
                  class="j3-month-picker-nav"
                  aria-label="Previous 12 years"
                  :disabled="yearJumpStart <= yearBounds.minYear"
                  @click="shiftYearJumpPage(-1)"
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <span class="j3-month-picker-jump-range">
                  {{ pad(yearJumpYears[0]!.year, 4) }}–{{ pad(yearJumpYears[11]!.year, 4) }}
                </span>
                <button
                  type="button"
                  class="j3-month-picker-nav"
                  aria-label="Next 12 years"
                  :disabled="yearJumpYears[11]!.year >= yearBounds.maxYear"
                  @click="shiftYearJumpPage(1)"
                >
                  <span aria-hidden="true">›</span>
                </button>
              </div>
              <div class="j3-month-picker-grid">
                <button
                  v-for="item in yearJumpYears"
                  :key="item.year"
                  type="button"
                  class="j3-month-picker-year-cell"
                  :disabled="item.disabled"
                  :aria-pressed="item.current ? 'true' : 'false'"
                  @click="selectJumpYear(item.year)"
                >
                  {{ pad(item.year, 4) }}
                </button>
              </div>
            </div>

            <div
              v-else
              class="j3-month-picker-grid"
              role="group"
              :aria-labelledby="yearHeadingId"
              @mouseleave="hoverIndex = null"
            >
              <button
                v-for="cell in monthCells"
                :key="cell.iso"
                type="button"
                class="j3-month-picker-cell"
                v-bind="{
                  'data-month': cell.iso,
                  'data-current': cell.isCurrent ? 'true' : undefined,
                  'data-span-start': cell.isSpanStart ? 'true' : undefined,
                  'data-span-end': cell.isSpanEnd ? 'true' : undefined,
                  'data-in-span': cell.inSpan ? 'true' : undefined,
                  'data-in-preview': cell.inPreview ? 'true' : undefined,
                  'data-span-invalid': cell.invalidPreview ? 'true' : undefined,
                }"
                :tabindex="cell.index === rovingIndex ? 0 : -1"
                :disabled="cell.disabled"
                :aria-label="cell.ariaLabel"
                :aria-pressed="cell.selected ? 'true' : 'false'"
                @click="onMonthSelect(cell.index, $event, close)"
                @keydown="onCellKeydown(cell.index, $event, close)"
                @mouseenter="hoverIndex = cell.index; previewSource = 'hover'"
                @focus="focusedIndex = cell.index; previewSource = 'focus'"
              >
                <span class="j3-month-picker-check" aria-hidden="true">{{ cell.selected ? "✓" : "" }}</span>
                <span class="j3-month-picker-cell-label">{{ cell.shortLabel }}</span>
              </button>
            </div>

            <div class="j3-month-picker-footer">
              <div class="j3-month-picker-footer-info">
                <span class="j3-month-picker-summary">{{ dialogSummaryText }}</span>
                <span
                  v-if="dialogHintText"
                  class="j3-month-picker-hint"
                  :class="{ 'j3-month-picker-hint--error': Boolean(dialogNotice || spanPreview.invalid) }"
                >
                  {{ dialogHintText }}
                </span>
              </div>
              <div class="j3-month-picker-actions">
                <J3Button
                  v-if="hasValue || spanDraftStart !== null"
                  variant="tertiary"
                  @click="clearFromDialog(close)"
                >Clear</J3Button>
                <J3Button
                  v-if="mode === 'multiple'"
                  variant="secondary"
                  @click="close"
                >Done</J3Button>
              </div>
            </div>
          </div>
        </template>
      </J3Popover>

      <button
        v-if="hasValue && !isDisabled"
        type="button"
        class="j3-month-picker-clear"
        :aria-label="label ? `Clear ${label}` : 'Clear selected months'"
        @click="clearSelection"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>

    <div v-if="showOwnError" :id="errorId" class="j3-month-picker-error" role="alert">
      <span aria-hidden="true">×</span>
      <span>{{ effectiveError }}</span>
    </div>

    <span class="j3-month-picker-sr" role="status" aria-live="polite" aria-atomic="true">
      {{ liveAnnouncement }}
    </span>
  </div>
</template>
