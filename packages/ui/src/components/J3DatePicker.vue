<script lang="ts">
import { computed, defineComponent, provide } from "vue";
import type { J3FieldControl } from "../metadata/field";
import { provideField } from "../primitives/field";
import { popupPlacementAnchorKey } from "../primitives/popup";

// Renderless boundary that isolates the companion J3TimePicker from any enclosing J3Field and
// J3DatePicker's placement anchor so J3TextField alone owns them in both DOM and SSR, with zero extra DOM nodes.
const DatePickerTimeFieldBoundary = /* @__PURE__ */ defineComponent({
  name: "J3DatePickerTimeFieldBoundary",
  setup(_, { slots }) {
    provideField(computed(() => undefined as unknown as J3FieldControl));
    provide(popupPlacementAnchorKey, null);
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
import { useSelectable } from "../config";
import {
  datePickerDefaults,
  type J3DatePickerRuntimeProps,
} from "../metadata/date-picker";
import {
  civilDate,
  closestSelectableBase as closestBase,
  formatDayCount,
  formatIso,
  formatRangeDisplay,
  formatRangeSummary,
  formatShortDate,
  formatWordDate,
  inMinMax,
  normalizeDateInput,
  parseIso as parseCivilIso,
  parseRangeInput,
  todayDate,
  todayLocalCivil,
  validateDateRange,
  type J3DateRangeValue,
} from "../primitives/date-calendar";
import { useField, useFieldsetDisabled } from "../primitives/field";
import J3CalendarGrid from "../primitives/J3CalendarGrid.vue";
import { vJ3Scroll } from "../scroll";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";
import J3TextField from "./J3TextField.vue";
import J3TimePicker from "./J3TimePicker.vue";

defineOptions({ name: "J3DatePicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3DatePickerRuntimeProps>(), datePickerDefaults);
const emit = defineEmits<{
  "update:modelValue": [value: string | J3DateRangeValue];
  "update:time": [value: string];
  validity: [valid: boolean];
}>();
defineSlots<Record<never, never>>();

const isRangeMode = vueComputed(() => props.range === true || (props.range as unknown) === "");

const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const outerField = useField({ share: true });
const fieldsetDisabled = useFieldsetDisabled();

const isDisabled = vueComputed(
  () => props.disabled || fieldsetDisabled.value || Boolean(outerField?.value?.disabled),
);
const isRequired = vueComputed(() => props.required || Boolean(outerField?.value?.required));

const rootAttrs = vueComputed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "style" || key.startsWith("data-")) {
      out[key] = value;
    }
  }
  return out;
});

const formName = vueComputed(() => (typeof attrs.name === "string" && attrs.name ? attrs.name : undefined));
const resolvedStartName = vueComputed(() =>
  props.startName || (formName.value ? `${formName.value}-start` : undefined),
);
const resolvedEndName = vueComputed(() =>
  props.endName || (formName.value ? `${formName.value}-end` : undefined),
);
const formAttr = vueComputed(() => (typeof attrs.form === "string" ? attrs.form : undefined));
const dialogId = `${useId()}-calendar`;

const controlAttrs = vueComputed<Record<string, unknown>>(() => {
  // Enter commits the date; an app can name another key.
  const out: Record<string, unknown> = { enterkeyhint: "done" };
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "style" || key === "name" || key.startsWith("data-")) continue;
    out[key] = value;
  }
  const invoke = (handler: unknown, event: Event) => {
    if (typeof handler === "function") handler(event);
    else if (Array.isArray(handler)) {
      for (const fn of handler) if (typeof fn === "function") fn(event);
    }
  };
  const callerFocus = out.onFocus;
  const callerBlur = out.onBlur;
  const callerKeydown = out.onKeydown;
  out.onFocus = (event: FocusEvent) => {
    onInputFocus();
    invoke(callerFocus, event);
  };
  out.onBlur = (event: FocusEvent) => {
    onInputBlur();
    invoke(callerBlur, event);
  };
  out.onKeydown = (event: KeyboardEvent) => {
    onInputKeydown(event);
    invoke(callerKeydown, event);
  };
  return out;
});

const INVALID_MESSAGE = "Enter a valid date within range.";

function inRange(iso: string): boolean {
  return inMinMax(iso, props.min, props.max);
}

function parseIso(iso: string, ignoreRange = false): Date | null {
  return parseCivilIso(iso, props.min, props.max, ignoreRange);
}

function closestSelectableBase(base: Date): Date {
  return closestBase(base, props.min, props.max);
}

function normalizeInput(raw: string): string {
  return normalizeDateInput(raw);
}

const mounted = ref(false);
const isNarrowViewport = ref(false);
const isCoarsePointer = ref(false);
const isSheetMode = vueComputed(() => isRangeMode.value && (isNarrowViewport.value || isCoarsePointer.value));

function formatShort(iso: string): string {
  return formatShortDate(iso, mounted.value);
}

const model = useModel(props, "modelValue");
const singleModelValue = vueComputed(() =>
  typeof model.value === "string" ? model.value : undefined,
);
const rangeModelValue = vueComputed<J3DateRangeValue>(() => {
  if (isRangeMode.value && typeof model.value === "object" && model.value !== null) {
    const val = model.value as Partial<J3DateRangeValue>;
    return { start: val.start ?? "", end: val.end ?? "" };
  }
  return { start: "", end: "" };
});

const draft = ref<string | undefined>(undefined);
const editing = ref(false);
const bad = ref(false);
const rangeInternalError = ref<string | undefined>(undefined);
// In the docs' specimen mode the calendar starts open; J3Popover draws it in place.
const specimen = inject<boolean>("j3-specimen", false);
const popOpen = ref(specimen);
const rootEl = useTemplateRef<HTMLDivElement>("rootEl");
const hiddenInput = useTemplateRef<HTMLInputElement>("hiddenInput");
const hiddenStartInput = useTemplateRef<HTMLInputElement>("hiddenStartInput");
const hiddenEndInput = useTemplateRef<HTMLInputElement>("hiddenEndInput");
const calendarGrid = useTemplateRef<InstanceType<typeof J3CalendarGrid>>("calendarGrid");
const textField = useTemplateRef<InstanceType<typeof J3TextField>>("textField");

vueProvide(popupPlacementAnchorKey, () => rootEl.value?.querySelector<HTMLElement>(".j3-text-field-box") ?? null);

function deterministicFallbackToday(): Date {
  const startVal = isRangeMode.value ? rangeModelValue.value.start : singleModelValue.value;
  const fromModel = startVal ? parseCivilIso(startVal, undefined, undefined, true) : null;
  if (fromModel) return fromModel;
  const fromMin = props.min ? parseCivilIso(props.min, undefined, undefined, true) : null;
  if (fromMin) return fromMin;
  const fromMax = props.max ? parseCivilIso(props.max, undefined, undefined, true) : null;
  if (fromMax) return fromMax;
  return civilDate(2026, 11, 12);
}

const initialToday = isRangeMode.value ? deterministicFallbackToday() : todayLocalCivil();
const viewMonth = ref(civilDate(initialToday.getUTCFullYear(), initialToday.getUTCMonth(), 1));
const todayIso = ref(formatIso(initialToday));

// Range selection state
const pickingStart = ref<string | null>(null);
const pendingEnd = ref<string | null>(null);
const hoverIso = ref<string | null>(null);
const focusedCalendarIso = ref<string | null>(null);
const previewSource = ref<"hover" | "focus" | null>(null);
const calendarNotice = ref<string>("");
const liveAnnouncement = ref<string>("");

let narrowMql: MediaQueryList | null = null;
let coarseMql: MediaQueryList | null = null;

function updateViewportFlags(): void {
  if (typeof window === "undefined") return;
  isNarrowViewport.value = narrowMql ? narrowMql.matches : window.innerWidth <= 680;
  isCoarsePointer.value = coarseMql ? coarseMql.matches : false;
}

let midnightTimer: ReturnType<typeof setTimeout> | null = null;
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

interface PendingReset {
  event: Event;
  timer: ReturnType<typeof setTimeout> | null;
  patternModified: boolean;
  savedPattern: string | null;
  bubbleCleanups: (() => void)[];
}

const HAS_V_FLAG = (() => {
  try {
    new RegExp("", "v");
    return true;
  } catch {
    return false;
  }
})();

const resetTick = ref(0);
watch(resetTick, () => {
  settleFinishedReset();
});

let submitTarget: EventTarget | null = null;
let boundForm: HTMLFormElement | null = null;
let unmounted = false;
let pendingReset: PendingReset | null = null;
let resetMicrotaskQueued = false;
const handledSubmitEvents = new WeakSet<Event>();

function escapePatternLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesHtmlPattern(pattern: string, value: string): boolean {
  if (value === "") return true;
  try {
    return new RegExp(`^(?:${pattern})$`, HAS_V_FLAG ? "v" : "u").test(value);
  } catch {
    return true;
  }
}

function restorePendingPattern(pending: PendingReset, inputEl: HTMLInputElement | null | undefined): void {
  if (!pending.patternModified || !inputEl) return;
  if (pending.savedPattern === null) inputEl.removeAttribute("pattern");
  else inputEl.setAttribute("pattern", pending.savedPattern);
}

function clearPendingReset(): void {
  const pending = pendingReset;
  if (!pending) return;
  pendingReset = null;
  if (pending.timer !== null) clearTimeout(pending.timer);
  for (const cleanup of pending.bubbleCleanups) cleanup();
}

function flushPendingReset(options?: { preserveInputValue?: boolean }): boolean {
  const pending = pendingReset;
  if (!pending) return false;
  clearPendingReset();
  if (unmounted) return false;
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  restorePendingPattern(pending, inputEl);
  if (pending.event.defaultPrevented) {
    if (!options?.preserveInputValue && inputEl && inputEl.value !== displayedValue.value) {
      inputEl.value = displayedValue.value;
    }
    syncNativeValidity();
    return false;
  }
  draft.value = undefined;
  bad.value = false;
  rangeInternalError.value = undefined;
  pickingStart.value = null;
  pendingEnd.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  const resetText = isRangeMode.value
    ? (editing.value ? rangeIsoText.value : formatRangeDisplay(effectiveRange.value.start, effectiveRange.value.end, mounted.value))
    : (editing.value ? effectiveIso.value : formatShort(effectiveIso.value));
  if (inputEl) {
    if (options?.preserveInputValue) {
      setInputDefaultValue(inputEl, resetText);
    } else {
      inputEl.defaultValue = resetText;
      inputEl.value = resetText;
    }
  }
  if (isRangeMode.value) {
    syncHiddenRangeInputs(effectiveRange.value);
    syncNativeValidity();
  } else {
    if (hiddenInput.value) hiddenInput.value.value = effectiveIso.value;
    syncNativeValidity(effectiveIso.value);
  }
  return true;
}

function settleFinishedReset(options?: { preserveInputValue?: boolean }): boolean {
  if (pendingReset && pendingReset.event.eventPhase === 0) {
    return flushPendingReset(options);
  }
  return false;
}

function flushPendingResetIfFinished(event: Event): void {
  if (pendingReset?.event !== event) return;
  if (event.eventPhase !== 0) return;
  flushPendingReset();
}

function owningForm(inputEl: HTMLInputElement | null | undefined): HTMLFormElement | null {
  if (formAttr.value === "") return null;
  return inputEl?.form ?? null;
}

function onSubmitCapture(event: Event): void {
  if (handledSubmitEvents.has(event)) return;
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  const form = owningForm(inputEl);
  if (!inputEl || !form || event.target !== form) return;
  handledSubmitEvents.add(event);
  settleFinishedReset();
  if (isDisabled.value || props.readonly) return;
  if (isRangeMode.value) {
    if (draft.value !== undefined) {
      const ok = commitRangeTyped(false);
      if (!ok) {
        event.preventDefault();
      }
    } else {
      syncHiddenRangeInputs(effectiveRange.value);
      syncNativeValidity();
      if (!liveRangeValidation.value.valid) {
        rangeInternalError.value = liveRangeValidation.value.error;
        event.preventDefault();
      }
    }
    return;
  }
  if (draft.value !== undefined) {
    commit(editing.value);
  }
}

function setInputDefaultValue(inputEl: HTMLInputElement, nextDefault: string): void {
  const prev = inputEl.value;
  inputEl.defaultValue = nextDefault;
  if (inputEl.value !== prev) inputEl.value = prev;
}

function onFormResetCapture(event: Event): void {
  if (pendingReset?.event === event) return;
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  const form = owningForm(inputEl);
  if (!inputEl || !form || event.target !== form) return;
  settleFinishedReset();
  const inheritedPattern = pendingReset?.patternModified ? pendingReset.savedPattern : undefined;
  if (pendingReset) {
    restorePendingPattern(pendingReset, inputEl);
    clearPendingReset();
    syncNativeValidity();
  }
  if (event.defaultPrevented) {
    if (inputEl.value !== displayedValue.value) inputEl.value = displayedValue.value;
    syncNativeValidity();
    return;
  }
  const resetText = isRangeMode.value
    ? (editing.value ? rangeIsoText.value : formatRangeDisplay(effectiveRange.value.start, effectiveRange.value.end, mounted.value))
    : (editing.value ? effectiveIso.value : formatShort(effectiveIso.value));
  const curValue = inputEl.value;
  setInputDefaultValue(inputEl, resetText);
  const boundValid = isRangeMode.value
    ? validateDateRange(effectiveRange.value.start, effectiveRange.value.end, rangeLimits.value).valid
    : (effectiveIso.value === "" || parseIso(effectiveIso.value) !== null);
  let patternModified = false;
  let savedPattern: string | null = inheritedPattern !== undefined ? inheritedPattern : inputEl.getAttribute("pattern");
  if (!isDisabled.value && !props.readonly && !props.error) {
    if (boundValid && inputEl.validity.customError) {
      const callerAllowsReset = savedPattern === null || matchesHtmlPattern(savedPattern, resetText);
      const nextPattern = callerAllowsReset ? (resetText ? escapePatternLiteral(resetText) : "$^") : "$^";
      inputEl.setAttribute("pattern", nextPattern);
      inputEl.setCustomValidity("");
      patternModified = true;
    } else if (!boundValid && !inputEl.validity.customError) {
      const callerAllowsCur = savedPattern === null || matchesHtmlPattern(savedPattern, curValue);
      const nextPattern =
        callerAllowsCur && curValue !== resetText
          ? (curValue ? escapePatternLiteral(curValue) : "$^")
          : "$^";
      inputEl.setAttribute("pattern", nextPattern);
      patternModified = true;
    }
  }
  const bubbleCleanups: (() => void)[] = [];
  const timer = setTimeout(() => flushPendingResetIfFinished(event), 0);
  const pending: PendingReset = { event, timer, patternModified, savedPattern, bubbleCleanups };
  pendingReset = pending;
  const onTailCancelCheck = (ev: Event) => {
    if (pendingReset?.event !== ev) return;
    if (ev.defaultPrevented) {
      flushPendingReset();
      return;
    }
    if (ev.currentTarget === submitTarget) {
      const win = rootEl.value?.ownerDocument?.defaultView ?? null;
      if (win && submitTarget === rootEl.value?.ownerDocument) {
        const onWinBubble = (winEv: Event) => {
          if (pendingReset?.event === winEv && winEv.defaultPrevented) {
            flushPendingReset();
          }
        };
        win.addEventListener("reset", onWinBubble, { once: true });
        pending.bubbleCleanups.push(() => win.removeEventListener("reset", onWinBubble));
      }
    }
  };
  form.addEventListener("reset", onTailCancelCheck, { once: true });
  bubbleCleanups.push(() => form.removeEventListener("reset", onTailCancelCheck));
  if (submitTarget && submitTarget !== form) {
    submitTarget.addEventListener("reset", onTailCancelCheck, { once: true });
    bubbleCleanups.push(() => submitTarget?.removeEventListener("reset", onTailCancelCheck));
  }
  if (!resetMicrotaskQueued) {
    resetMicrotaskQueued = true;
    queueMicrotask(() => {
      resetMicrotaskQueued = false;
      settleFinishedReset();
    });
  }
  resetTick.value += 1;
}

function onFormResetBubble(event: Event): void {
  if (pendingReset?.event !== event) return;
  if (event.defaultPrevented) {
    flushPendingReset();
  }
}

function unbindTarget(target: EventTarget | null): void {
  if (!target) return;
  target.removeEventListener("submit", onSubmitCapture, true);
  target.removeEventListener("reset", onFormResetCapture, true);
  target.removeEventListener("reset", onFormResetBubble, false);
}

function bindTarget(target: EventTarget | null): void {
  if (!target) return;
  target.addEventListener("submit", onSubmitCapture, true);
  target.addEventListener("reset", onFormResetCapture, true);
  target.addEventListener("reset", onFormResetBubble, false);
}

function bindSubmitTarget(): void {
  const nextTarget = rootEl.value?.getRootNode() ?? null;
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  const nextForm = owningForm(inputEl);
  if (nextTarget !== submitTarget) {
    if (submitTarget && submitTarget !== boundForm) unbindTarget(submitTarget);
    submitTarget = nextTarget;
    if (submitTarget && submitTarget !== boundForm) bindTarget(submitTarget);
  }
  if (nextForm !== boundForm) {
    if (boundForm && boundForm !== submitTarget) unbindTarget(boundForm);
    boundForm = nextForm;
    if (boundForm && boundForm !== submitTarget) bindTarget(boundForm);
  }
}

onBeforeUnmount(() => {
  mounted.value = false;
  unmounted = true;
  clearPendingReset();
  clearMidnightTimer();
  narrowMql?.removeEventListener("change", updateViewportFlags);
  coarseMql?.removeEventListener("change", updateViewportFlags);
  unbindTarget(submitTarget);
  if (boundForm && boundForm !== submitTarget) unbindTarget(boundForm);
  submitTarget = null;
  boundForm = null;
});

let lastSelfCommit: string | undefined;
let selfCommitSeq = 0;
const pendingCommitIso = ref<string | undefined>(undefined);
const pendingRangeCommit = ref<J3DateRangeValue | null>(null);
let rangeCommitSeq = 0;

watch(
  () => singleModelValue.value,
  (next) => {
    if (isRangeMode.value) return;
    if (lastSelfCommit !== undefined && next === lastSelfCommit) {
      lastSelfCommit = undefined;
      pendingCommitIso.value = undefined;
      return;
    }
    lastSelfCommit = undefined;
    pendingCommitIso.value = undefined;
    draft.value = undefined;
    bad.value = false;
  },
);

watch(
  () => [rangeModelValue.value.start, rangeModelValue.value.end],
  ([nextStart, nextEnd]) => {
    if (!isRangeMode.value) return;
    const normalized = { start: nextStart ?? "", end: nextEnd ?? "" };
    if (
      pendingRangeCommit.value &&
      pendingRangeCommit.value.start === normalized.start &&
      pendingRangeCommit.value.end === normalized.end
    ) {
      pendingRangeCommit.value = null;
      return;
    }
    pendingRangeCommit.value = null;
    draft.value = undefined;
    rangeInternalError.value = undefined;
    syncHiddenRangeInputs(normalized);
  },
);

watch(popOpen, (shown) => {
  if (!shown) {
    clearMidnightTimer();
    pickingStart.value = null;
    pendingEnd.value = null;
    hoverIso.value = null;
    focusedCalendarIso.value = null;
    calendarNotice.value = "";
    calendarGrid.value?.resetFocus();
    return;
  }
  scheduleMidnightRefresh();
  showMonth();
  // J3Popover focuses the panel's first button (‹) as it shows the panel in this same flush. The calendar starts on
  // its day instead, so the focus ring and the arrow keys begin in the grid. A specimen takes no focus.
  if (!specimen) {
    void nextTick(() => {
      if (popOpen.value) calendarGrid.value?.focusRovingDay();
    });
  }
});

function showMonth(): void {
  const now = mounted.value || !isRangeMode.value ? todayLocalCivil() : deterministicFallbackToday();
  todayIso.value = formatIso(now);
  if (isRangeMode.value) {
    const parsedDraft = draft.value !== undefined ? parseRangeInput(draft.value).start : "";
    const rawBase =
      parseCivilIso(parsedDraft, undefined, undefined, true) ??
      parseCivilIso(effectiveRange.value.start, undefined, undefined, true) ??
      now;
    const base = closestSelectableBase(rawBase);
    viewMonth.value = civilDate(base.getUTCFullYear(), base.getUTCMonth(), 1);
    calendarGrid.value?.resetFocus();
    return;
  }
  const normalizedDraft = normalizeInput(currentDraft.value);
  const rawBase = parseIso(normalizedDraft, true) ?? parseIso(effectiveIso.value, true) ?? now;
  const base = closestSelectableBase(rawBase);
  viewMonth.value = civilDate(base.getUTCFullYear(), base.getUTCMonth(), 1);
  calendarGrid.value?.resetFocus();
}

watch(
  () => isDisabled.value || props.readonly,
  (locked) => {
    if (locked && popOpen.value) popOpen.value = false;
  },
);

const selectedIso = vueComputed(() => singleModelValue.value ?? "");
const effectiveIso = vueComputed(() => pendingCommitIso.value ?? selectedIso.value);
const hiddenIso = vueComputed(() => effectiveIso.value);
const currentDraft = vueComputed(() => draft.value ?? effectiveIso.value);

const effectiveRange = vueComputed<J3DateRangeValue>(() =>
  pendingRangeCommit.value ?? {
    start: rangeModelValue.value.start,
    end: rangeModelValue.value.end,
  },
);
const hasRangeValue = vueComputed(() => Boolean(effectiveRange.value.start || effectiveRange.value.end));
const rangeIsoText = vueComputed(() => {
  const { start, end } = effectiveRange.value;
  if (!start && !end) return "";
  if (start && end) return `${start} – ${end}`;
  return start || end;
});

const rangeLimits = vueComputed(() => ({
  min: props.min,
  max: props.max,
  maxSpan: props.maxSpan,
  disabledDates: Array.isArray(props.disabledDates) ? [...props.disabledDates] : props.disabledDates,
}));

const liveRangeValidation = vueComputed(() => {
  if (!isRangeMode.value || isDisabled.value || props.readonly) {
    return { valid: true as const, error: undefined as string | undefined };
  }
  if (props.error) return { valid: false as const, error: props.error };
  if (draft.value === undefined) {
    return validateDateRange(effectiveRange.value.start, effectiveRange.value.end, rangeLimits.value);
  }
  const raw = draft.value;
  const parsed = parseRangeInput(raw);
  if (isRequired.value && !parsed.start && !parsed.end && raw.length > 0 && raw.trim() === "") {
    return { valid: false as const, error: "Enter both a start and end date." };
  }
  return validateDateRange(parsed.start, parsed.end, rangeLimits.value);
});

const displayedValue = vueComputed(() => {
  if (isRangeMode.value) {
    if (draft.value !== undefined) return draft.value;
    if (editing.value || rangeInternalError.value) return rangeIsoText.value;
    return formatRangeDisplay(effectiveRange.value.start, effectiveRange.value.end, mounted.value);
  }
  return editing.value || bad.value ? currentDraft.value : formatShort(currentDraft.value);
});

const effectiveError = vueComputed(() => {
  if (props.error) return props.error;
  if (isRangeMode.value) return rangeInternalError.value;
  return bad.value ? INVALID_MESSAGE : undefined;
});

// Range preview & summary state
const previewState = vueComputed(() => {
  if (!isRangeMode.value) {
    return { start: "", end: "", isPreview: false, invalid: false, error: undefined as string | undefined };
  }
  if (pickingStart.value && pendingEnd.value) {
    const check = validateDateRange(pickingStart.value, pendingEnd.value, rangeLimits.value);
    return {
      start: pickingStart.value,
      end: pendingEnd.value,
      isPreview: false,
      invalid: !check.valid,
      error: check.error,
    };
  }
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
    const check = validateDateRange(pickingStart.value, candidateEnd, rangeLimits.value);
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

const rangeSummaryText = vueComputed(() => {
  if (pickingStart.value) {
    if (pendingEnd.value) {
      return formatRangeSummary(pickingStart.value, pendingEnd.value, mounted.value);
    }
    if (previewState.value.end) {
      return formatRangeSummary(previewState.value.start, previewState.value.end, mounted.value);
    }
    return `Start: ${formatShortDate(pickingStart.value, mounted.value)} — Choose end`;
  }
  return formatRangeSummary(effectiveRange.value.start, effectiveRange.value.end, mounted.value);
});

const calendarHintText = vueComputed(() => {
  if (calendarNotice.value) return calendarNotice.value;
  if (previewState.value.invalid && previewState.value.error) return previewState.value.error;
  if (props.maxSpan !== undefined && Number.isFinite(props.maxSpan) && props.maxSpan > 0) {
    return `Max ${formatDayCount(Math.floor(props.maxSpan))}`;
  }
  return "";
});

// Range presets appear ONLY when explicitly given as a non-empty array.
const resolvedPresets = vueComputed(() => {
  if (!isRangeMode.value || !Array.isArray(props.presets) || props.presets.length === 0) return [];
  const baseToday = todayIso.value;
  return props.presets.map((preset) => {
    const range = typeof preset.value === "function" ? preset.value(baseToday) : preset.value;
    const check = validateDateRange(range.start, range.end, rangeLimits.value);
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

const canPickTodayRange = vueComputed(() =>
  validateDateRange(todayIso.value, todayIso.value, rangeLimits.value).valid,
);

const canConfirmSheetRange = vueComputed(() => {
  if (pickingStart.value && pendingEnd.value) {
    return validateDateRange(pickingStart.value, pendingEnd.value, rangeLimits.value).valid;
  }
  if (!pickingStart.value && effectiveRange.value.start && effectiveRange.value.end) {
    return validateDateRange(effectiveRange.value.start, effectiveRange.value.end, rangeLimits.value).valid;
  }
  return false;
});

function syncHiddenRangeInputs(range: J3DateRangeValue = effectiveRange.value): void {
  if (hiddenStartInput.value) hiddenStartInput.value.value = range.start;
  if (hiddenEndInput.value) hiddenEndInput.value.value = range.end;
}

function syncNativeValidity(rawDraft: string = currentDraft.value): void {
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  if (!inputEl) return;
  if (isRangeMode.value) {
    const defaultDisplay = editing.value
      ? rangeIsoText.value
      : formatRangeDisplay(effectiveRange.value.start, effectiveRange.value.end, mounted.value);
    setInputDefaultValue(inputEl, defaultDisplay);
    if (isDisabled.value || props.readonly) {
      inputEl.setCustomValidity("");
      return;
    }
    const msg = liveRangeValidation.value.valid ? "" : (liveRangeValidation.value.error ?? "Invalid date range.");
    inputEl.setCustomValidity(msg);
    return;
  }
  setInputDefaultValue(inputEl, editing.value ? effectiveIso.value : formatShort(effectiveIso.value));
  if (isDisabled.value || props.readonly) {
    inputEl.setCustomValidity("");
    return;
  }
  if (props.error) {
    inputEl.setCustomValidity(props.error);
    return;
  }
  const normalized = normalizeInput(rawDraft);
  if (normalized === "") {
    inputEl.setCustomValidity(isRequired.value && inputEl.value !== "" ? INVALID_MESSAGE : "");
    return;
  }
  inputEl.setCustomValidity(parseIso(normalized) === null ? INVALID_MESSAGE : "");
}

if (popOpen.value) showMonth();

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
    showMonth();
    scheduleMidnightRefresh();
  }
  syncNativeValidity();
  bindSubmitTarget();
});

watch(
  [
    () => props.error,
    () => props.min,
    () => props.max,
    () => singleModelValue.value,
    liveRangeValidation,
    isDisabled,
    isRequired,
    () => props.readonly,
    bad,
    draft,
    formAttr,
  ],
  () => {
    bindSubmitTarget();
    syncNativeValidity();
  },
  { flush: "post" },
);

let fromClearButton = false;
function onRootClickCapture(event: Event): void {
  const target = event.target as Element | null;
  if (target?.closest?.(".j3-text-field-clear")) {
    fromClearButton = true;
  }
}

function onRootClickBubble(): void {
  fromClearButton = false;
}

function commitRange(next: J3DateRangeValue): void {
  const normalized: J3DateRangeValue = { start: next.start, end: next.end };
  const seq = ++rangeCommitSeq;
  pendingRangeCommit.value = normalized;
  draft.value = undefined;
  rangeInternalError.value = undefined;
  syncHiddenRangeInputs(normalized);
  emit("validity", true);
  model.value = normalized;
  syncNativeValidity();
  void nextTick(() => {
    if (rangeCommitSeq === seq) {
      pendingRangeCommit.value = null;
      syncHiddenRangeInputs(effectiveRange.value);
      syncNativeValidity();
    }
  });
}

function commitRangeTyped(keepEditing = false): boolean {
  if (isDisabled.value || props.readonly) return true;
  if (!keepEditing) editing.value = false;
  const raw = draft.value ?? rangeIsoText.value;
  const parsed = parseRangeInput(raw);
  const hasWhitespaceRequired =
    isRequired.value && !parsed.start && !parsed.end && raw.length > 0 && raw.trim() === "";
  const result = hasWhitespaceRequired
    ? { valid: false, error: "Enter both a start and end date." }
    : validateDateRange(parsed.start, parsed.end, rangeLimits.value);
  if (result.valid) {
    commitRange({ start: parsed.start, end: parsed.end });
    liveAnnouncement.value =
      parsed.start && parsed.end
        ? `Selected ${formatRangeSummary(parsed.start, parsed.end, mounted.value)}.`
        : "Date range cleared.";
    return true;
  }
  rangeInternalError.value = result.error;
  draft.value = raw;
  emit("validity", false);
  liveAnnouncement.value = result.error ?? "Invalid date range.";
  syncNativeValidity();
  return false;
}

function commit(keepEditing = false): void {
  if (isRangeMode.value) {
    commitRangeTyped(keepEditing);
    return;
  }
  if (isDisabled.value || props.readonly) return;
  if (!keepEditing) editing.value = false;
  const normalized = normalizeInput(currentDraft.value);
  const valid = normalized === "" || parseIso(normalized) !== null;
  bad.value = !valid;
  emit("validity", valid);
  if (valid) {
    draft.value = undefined;
    if (hiddenInput.value) hiddenInput.value.value = normalized;
    if (singleModelValue.value === normalized) {
      selfCommitSeq += 1;
      lastSelfCommit = undefined;
      pendingCommitIso.value = undefined;
      emit("update:modelValue", normalized);
    } else {
      const seq = ++selfCommitSeq;
      lastSelfCommit = normalized;
      pendingCommitIso.value = normalized;
      model.value = normalized;
      void nextTick(() => {
        if (selfCommitSeq === seq) {
          lastSelfCommit = undefined;
          pendingCommitIso.value = undefined;
        }
      });
    }
  } else {
    draft.value = normalized;
  }
  syncNativeValidity(normalized);
}

function onRootInputCapture(event: Event): void {
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  if (!inputEl || event.target !== inputEl) return;
  if (isDisabled.value || props.readonly) return;
  bindSubmitTarget();
  if (pendingReset && pendingReset.event.eventPhase === 0) {
    const postResetValue = inputEl.value;
    flushPendingReset({ preserveInputValue: true });
    draft.value = postResetValue;
    syncNativeValidity();
  }
}

function onTextFieldUpdate(next: string): void {
  const cleared = fromClearButton;
  fromClearButton = false;
  if (isDisabled.value || props.readonly) return;
  bindSubmitTarget();
  settleFinishedReset({ preserveInputValue: true });
  draft.value = next;
  // Clearing via the clear × button commits immediately even while focused or unfocused;
  // ordinary typing/backspacing keeps the draft uncommitted until Enter or blur.
  if (next === "" && cleared) {
    if (isRangeMode.value) {
      pickingStart.value = null;
      pendingEnd.value = null;
      hoverIso.value = null;
      calendarNotice.value = "";
      commitRange({ start: "", end: "" });
      liveAnnouncement.value = "Date range cleared.";
    } else {
      commit(editing.value);
    }
  } else {
    syncNativeValidity();
  }
}

function onInputFocus(): void {
  if (isDisabled.value || props.readonly) return;
  bindSubmitTarget();
  settleFinishedReset();
  editing.value = true;
}

function onInputBlur(): void {
  if (isDisabled.value || props.readonly) return;
  bindSubmitTarget();
  settleFinishedReset();
  if (draft.value !== undefined) {
    commit(false);
  } else {
    editing.value = false;
    if (isRangeMode.value) {
      const check = validateDateRange(effectiveRange.value.start, effectiveRange.value.end, rangeLimits.value);
      rangeInternalError.value = check.valid ? undefined : check.error;
      emit("validity", check.valid);
      syncNativeValidity();
    } else {
      const normalized = normalizeInput(effectiveIso.value);
      const valid = normalized === "" || parseIso(normalized) !== null;
      bad.value = !valid;
      emit("validity", valid);
      syncNativeValidity(normalized);
    }
  }
}

function onInputKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.key === "Process") return;
  if (isDisabled.value || props.readonly) return;
  const settledAccepted = settleFinishedReset();
  if (event.key === "Enter") {
    if (settledAccepted && draft.value === undefined) return;
    if (isRangeMode.value) event.preventDefault();
    commit(true);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    popOpen.value = true;
  }
}

function setPopOpen(next: boolean): void {
  if (next && (isDisabled.value || props.readonly)) return;
  popOpen.value = next;
}

function onTriggerClick(toggle: () => void): void {
  if (isDisabled.value || props.readonly) return;
  toggle();
}

const activeDraftIso = vueComputed(() => {
  if (isRangeMode.value) {
    const start = draft.value !== undefined ? parseRangeInput(draft.value).start : effectiveRange.value.start;
    return parseCivilIso(start, undefined, undefined, true) ? start : "";
  }
  const normalized = normalizeInput(currentDraft.value);
  return parseIso(normalized, true) ? normalized : "";
});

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

function pick(iso: string, close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  if (!isRangeMode.value) {
    draft.value = iso;
    commit(false);
    close();
    return;
  }
  // Range mode selection: first tap sets start, second tap before start restarts, second tap on/after start completes.
  if (!pickingStart.value || pendingEnd.value || iso < pickingStart.value) {
    pickingStart.value = iso;
    pendingEnd.value = null;
    // The preview starts with the next hover or focus move, so the picked day reads Start, never a 1-day range.
    hoverIso.value = null;
    focusedCalendarIso.value = null;
    calendarNotice.value = "";
    liveAnnouncement.value = `Start date set to ${formatWordDate(iso)}. Choose an end date.`;
    return;
  }
  const check = validateDateRange(pickingStart.value, iso, rangeLimits.value);
  if (!check.valid) {
    calendarNotice.value = check.error ?? "Invalid range.";
    liveAnnouncement.value = calendarNotice.value;
    return;
  }
  if (isSheetMode.value) {
    pendingEnd.value = iso;
    hoverIso.value = null;
    calendarNotice.value = "";
    liveAnnouncement.value = `Ready to confirm ${formatRangeSummary(pickingStart.value, iso, mounted.value)}.`;
    return;
  }
  const committed: J3DateRangeValue = { start: pickingStart.value, end: iso };
  pickingStart.value = null;
  pendingEnd.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange(committed);
  liveAnnouncement.value = `Selected ${formatRangeSummary(committed.start, committed.end, mounted.value)}.`;
  close();
}

function confirmSheetRange(close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  const target: J3DateRangeValue =
    pickingStart.value && pendingEnd.value
      ? { start: pickingStart.value, end: pendingEnd.value }
      : { start: effectiveRange.value.start, end: effectiveRange.value.end };
  const check = validateDateRange(target.start, target.end, rangeLimits.value);
  if (!check.valid || !target.start || !target.end) {
    calendarNotice.value = check.error ?? "Choose a start and end date.";
    liveAnnouncement.value = calendarNotice.value;
    return;
  }
  pickingStart.value = null;
  pendingEnd.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange(target);
  liveAnnouncement.value = `Selected ${formatRangeSummary(target.start, target.end, mounted.value)}.`;
  close();
}

function clearRangeFromCalendar(close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  pickingStart.value = null;
  pendingEnd.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange({ start: "", end: "" });
  liveAnnouncement.value = "Date range cleared.";
  close();
}

function applyPreset(range: J3DateRangeValue, valid: boolean, close: () => void): void {
  if (isDisabled.value || props.readonly || !valid) return;
  pickingStart.value = null;
  pendingEnd.value = null;
  hoverIso.value = null;
  calendarNotice.value = "";
  commitRange(range);
  liveAnnouncement.value = `Selected ${formatRangeSummary(range.start, range.end, mounted.value)}.`;
  close();
}

function pickToday(close: () => void): void {
  const live = formatIso(todayLocalCivil());
  todayIso.value = live;
  if (isRangeMode.value) {
    const check = validateDateRange(live, live, rangeLimits.value);
    if (!check.valid) return;
    pickingStart.value = null;
    pendingEnd.value = null;
    hoverIso.value = null;
    calendarNotice.value = "";
    commitRange({ start: live, end: live });
    liveAnnouncement.value = `Selected ${formatRangeSummary(live, live, mounted.value)}.`;
    close();
    return;
  }
  if (!inRange(live)) return;
  pick(live, close);
}

function onTimeUpdate(value: string): void {
  emit("update:time", value);
}

defineExpose({
  focus: () => textField.value?.focus(),
});
</script>

<template>
  <div
    ref="rootEl"
    class="j3-date-picker"
    :class="{ 'j3-date-picker--range': isRangeMode }"
    data-j3-cmp="J3DatePicker"
    :data-j3-selectable="String(selectable)"
    v-bind="rootAttrs"
    @click.capture="onRootClickCapture"
    @click="onRootClickBubble"
    @input.capture="onRootInputCapture"
  >
    <input
      v-if="!isRangeMode && formName"
      ref="hiddenInput"
      type="hidden"
      :name="formName"
      :form="formAttr"
      :value="hiddenIso"
      :disabled="isDisabled"
    />
    <input
      v-if="isRangeMode && resolvedStartName"
      ref="hiddenStartInput"
      type="hidden"
      :name="resolvedStartName"
      :form="formAttr"
      :value="effectiveRange.start"
      :disabled="isDisabled"
    />
    <input
      v-if="isRangeMode && resolvedEndName"
      ref="hiddenEndInput"
      type="hidden"
      :name="resolvedEndName"
      :form="formAttr"
      :value="effectiveRange.end"
      :disabled="isDisabled"
    />

    <J3TextField
      ref="textField"
      v-bind="controlAttrs"
      :model-value="displayedValue"
      :label="label"
      :placeholder="placeholder || 'All'"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :clearable="isRangeMode ? hasRangeValue : Boolean(selectedIso)"
      :error="effectiveError"
      :selectable="selectable"
      @update:model-value="onTextFieldUpdate"
    >
      <template #suffix>
        <J3Popover
          :label="isRangeMode ? 'Date range calendar' : 'Calendar'"
          :open="popOpen"
          :disabled="isDisabled || readonly"
          :selectable="selectable"
          @update:open="setPopOpen"
        >
          <template #trigger="{ toggle, open: isPopOpen }">
            <button
              type="button"
              class="j3-date-picker-trigger"
              :aria-label="isRangeMode ? 'Choose date range' : 'Choose date'"
              :aria-expanded="isPopOpen ? 'true' : 'false'"
              :aria-controls="isPopOpen ? dialogId : undefined"
              aria-haspopup="dialog"
              :disabled="isDisabled || readonly"
              @click="onTriggerClick(toggle)"
            >
              <span class="j3-date-picker-end" aria-hidden="true">
                <svg
                  class="j3-date-picker-chevron"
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
              :aria-label="isRangeMode ? 'Date range calendar' : 'Calendar'"
              class="j3-date-picker-dialog"
              :class="{
                'j3-date-picker-dialog--range': isRangeMode,
                'j3-date-picker-dialog--sheet': isSheetMode,
              }"
            >
              <template v-if="isRangeMode">
                <div class="j3-date-picker-range-body">
                  <div
                    v-if="resolvedPresets.length > 0"
                    class="j3-date-picker-presets"
                    role="group"
                    aria-label="Quick picks"
                  >
                    <button
                      v-for="preset in resolvedPresets"
                      :key="preset.label"
                      type="button"
                      class="j3-date-picker-preset"
                      :disabled="!preset.valid"
                      :aria-pressed="preset.active ? 'true' : 'false'"
                      @click="applyPreset(preset.range, preset.valid, close)"
                    >{{ preset.label }}</button>
                  </div>

                  <div class="j3-date-picker-range-main">
                    <div v-j3-scroll :class="isSheetMode ? 'j3-date-picker-sheet-scroll' : undefined">
                      <J3CalendarGrid
                        ref="calendarGrid"
                        mode="range"
                        :months="1"
                        :stacked="isSheetMode"
                        :stacked-months="6"
                        :view-month="viewMonth"
                        :min="min"
                        :max="max"
                        :disabled-dates="disabledDates"
                        :range-start="previewState.start"
                        :range-end="previewState.end"
                        :active-draft-iso="activeDraftIso"
                        :is-preview="previewState.isPreview"
                        :preview-invalid="previewState.invalid"
                        :today-iso="todayIso"
                        :show-jump="true"
                        @update:view-month="viewMonth = $event"
                        @select="pick($event, close)"
                        @hover="onCalendarHover"
                        @focus-day="onCalendarFocusDay"
                      />
                    </div>
                    <div class="j3-date-picker-range-footer">
                      <div class="j3-date-picker-summary">
                        <span class="j3-date-picker-summary-text">{{ rangeSummaryText }}</span>
                        <span
                          v-if="calendarHintText"
                          class="j3-date-picker-hint"
                          :class="{ 'j3-date-picker-hint--error': Boolean(calendarNotice || previewState.invalid) }"
                        >{{ calendarHintText }}</span>
                      </div>
                      <div class="j3-date-picker-actions">
                        <J3Button variant="tertiary" @click="clearRangeFromCalendar(close)">All</J3Button>
                        <J3Button
                          v-if="isSheetMode"
                          variant="primary"
                          :disabled="!canConfirmSheetRange"
                          @click="confirmSheetRange(close)"
                        >Confirm</J3Button>
                        <J3Button
                          v-else
                          :disabled="!canPickTodayRange"
                          @click="pickToday(close)"
                        >Today</J3Button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>
              <template v-else>
                <J3CalendarGrid
                  ref="calendarGrid"
                  mode="single"
                  :months="1"
                  :view-month="viewMonth"
                  :min="min"
                  :max="max"
                  :selected-iso="selectedIso"
                  :active-draft-iso="activeDraftIso"
                  :today-iso="todayIso"
                  :show-jump="false"
                  @update:view-month="viewMonth = $event"
                  @select="pick($event, close)"
                />
                <div class="j3-date-picker-footer">
                  <J3Button variant="tertiary" @click="pick('', close)">All</J3Button>
                  <J3Button :disabled="!inRange(todayIso)" @click="pickToday(close)">Today</J3Button>
                </div>
              </template>
            </div>
          </template>
        </J3Popover>
      </template>
    </J3TextField>

    <DatePickerTimeFieldBoundary v-if="!isRangeMode && time !== undefined">
      <J3TimePicker
        label="Time"
        :model-value="time"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :selectable="selectable"
        @update:model-value="onTimeUpdate"
      />
    </DatePickerTimeFieldBoundary>

    <span v-if="isRangeMode" class="j3-date-picker-sr" aria-live="polite" aria-atomic="true">{{ liveAnnouncement }}</span>
  </div>
</template>
