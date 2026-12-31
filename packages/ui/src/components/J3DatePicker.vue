<script lang="ts">
import { computed, defineComponent } from "vue";
import type { J3FieldControl } from "../metadata/field";
import { provideField } from "../primitives/field";

// Renderless boundary that isolates the companion J3TimePicker from any enclosing J3Field so
// J3TextField alone owns field.id / labelId / describedBy in both DOM and SSR, with zero extra DOM nodes.
const DatePickerTimeFieldBoundary = /* @__PURE__ */ defineComponent({
  name: "J3DatePickerTimeFieldBoundary",
  setup(_, { slots }) {
    provideField(computed(() => undefined as unknown as J3FieldControl));
    return () => slots.default?.();
  },
});
</script>

<script setup lang="ts">
import { computed as vueComputed, inject, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  datePickerDefaults,
  type J3DatePickerEvents,
  type J3DatePickerProps,
} from "../metadata/date-picker";
import { useField, useFieldsetDisabled } from "../primitives/field";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";
import J3TextField from "./J3TextField.vue";
import J3TimePicker from "./J3TimePicker.vue";

export type { J3DatePickerEvents, J3DatePickerMethods, J3DatePickerProps } from "../metadata/date-picker";

defineOptions({ name: "J3DatePicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3DatePickerProps>(), datePickerDefaults);
const emit = defineEmits<J3DatePickerEvents>();
defineSlots<Record<never, never>>();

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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const FULL_MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
] as const;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const INVALID_MESSAGE = "Enter a valid date within range.";
const MIN_YEAR = 1;
const MAX_YEAR = 9999;

const pad = (n: number, len = 2): string => String(n).padStart(len, "0");

function civilDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(12, 0, 0, 0);
  return date;
}

const formatIso = (date: Date): string =>
  `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

function todayDate(): Date {
  return new Date();
}

function todayLocalCivil(): Date {
  const now = todayDate();
  return civilDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function inRange(iso: string): boolean {
  return (!props.min || iso >= props.min) && (!props.max || iso <= props.max);
}

function parseIso(iso: string, ignoreRange = false): Date | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = civilDate(year, month - 1, day);
  if (Number.isNaN(date.getTime()) || formatIso(date) !== iso) return null;
  return ignoreRange || inRange(iso) ? date : null;
}

function closestSelectableBase(base: Date): Date {
  const iso = formatIso(base);
  if (inRange(iso)) return base;
  const minDate = props.min ? parseIso(props.min, true) : null;
  const maxDate = props.max ? parseIso(props.max, true) : null;
  if (minDate && props.min && iso < props.min) return minDate;
  if (maxDate && props.max && iso > props.max) return maxDate;
  return base;
}

function monthHasEnabledDay(year: number, monthIndex: number): boolean {
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  const count = civilDate(year, monthIndex + 1, 0).getUTCDate();
  for (let day = 1; day <= count; day += 1) {
    if (inRange(formatIso(civilDate(year, monthIndex, day)))) return true;
  }
  return false;
}

function normalizeInput(raw: string): string {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^([A-Za-z]{3})([a-z]*)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  if (!match) return trimmed;
  const prefix = match[1].toLowerCase();
  const suffix = match[2].toLowerCase();
  const monthIdx = MONTHS.findIndex((m) => m.toLowerCase() === prefix);
  if (monthIdx < 0) return trimmed;
  const word = prefix + suffix;
  if (suffix && !FULL_MONTHS[monthIdx].startsWith(word)) return trimmed;
  const year = match[4] ?? pad(todayDate().getFullYear(), 4);
  const day = Number(match[3]);
  return `${year}-${pad(monthIdx + 1)}-${pad(day)}`;
}

const mounted = ref(false);

function formatShort(iso: string): string {
  const parsed = parseIso(iso, true);
  if (!parsed) return iso;
  // Before mount, always include the year so SSR HTML and client hydration
  // never depend on the host or browser timezone or clock.
  const currentYear = mounted.value ? todayDate().getFullYear() : null;
  return `${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCDate()}${parsed.getUTCFullYear() === currentYear ? "" : ` ${pad(parsed.getUTCFullYear(), 4)}`}`;
}

const model = useModel(props, "modelValue");
const draft = ref<string | undefined>(undefined);
const editing = ref(false);
const bad = ref(false);
// In the docs' specimen mode the calendar starts open; J3Popover draws it in place.
const popOpen = ref(inject<boolean>("j3-specimen", false));
const focusedDayIso = ref<string | null>(null);
const rootEl = useTemplateRef<HTMLDivElement>("rootEl");
const hiddenInput = useTemplateRef<HTMLInputElement>("hiddenInput");
const daysEl = useTemplateRef<HTMLDivElement>("daysEl");
const textField = useTemplateRef<InstanceType<typeof J3TextField>>("textField");

const initialToday = todayLocalCivil();
const viewMonth = ref(civilDate(initialToday.getUTCFullYear(), initialToday.getUTCMonth(), 1));
const todayIso = ref(formatIso(initialToday));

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
  const targetIso = effectiveIso.value;
  const resetText = editing.value ? targetIso : formatShort(targetIso);
  if (inputEl) {
    if (options?.preserveInputValue) {
      setInputDefaultValue(inputEl, resetText);
    } else {
      inputEl.defaultValue = resetText;
      inputEl.value = resetText;
    }
  }
  if (hiddenInput.value) hiddenInput.value.value = targetIso;
  syncNativeValidity(targetIso);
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
  const targetIso = effectiveIso.value;
  const resetText = editing.value ? targetIso : formatShort(targetIso);
  const curValue = inputEl.value;
  setInputDefaultValue(inputEl, resetText);
  // Keep native constraint validity accurate synchronously on both accepted and cancelled resets
  // (including when stopPropagation/stopImmediatePropagation skips bubble listeners), while
  // preserving any caller-supplied pattern attribute.
  const boundValid = targetIso === "" || parseIso(targetIso) !== null;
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
  // Register tail bubble listeners dynamically during capture so they execute after any pre- or
  // post-mount form/document/window cancellation listeners (including stopPropagation on form/doc).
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
  unbindTarget(submitTarget);
  if (boundForm && boundForm !== submitTarget) unbindTarget(boundForm);
  submitTarget = null;
  boundForm = null;
});

let lastSelfCommit: string | undefined;
let selfCommitSeq = 0;
const pendingCommitIso = ref<string | undefined>(undefined);

watch(
  () => model.value,
  (next) => {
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

watch(popOpen, (shown) => {
  if (!shown) {
    clearMidnightTimer();
    focusedDayIso.value = null;
    return;
  }
  scheduleMidnightRefresh();
  showMonth();
});

function showMonth(): void {
  const now = todayLocalCivil();
  todayIso.value = formatIso(now);
  const normalizedDraft = normalizeInput(currentDraft.value);
  const rawBase = parseIso(normalizedDraft, true) ?? parseIso(effectiveIso.value, true) ?? now;
  const base = closestSelectableBase(rawBase);
  viewMonth.value = civilDate(base.getUTCFullYear(), base.getUTCMonth(), 1);
  focusedDayIso.value = null;
}

watch(
  () => isDisabled.value || props.readonly,
  (locked) => {
    if (locked && popOpen.value) popOpen.value = false;
  },
);

const selectedIso = vueComputed(() => model.value ?? "");
const effectiveIso = vueComputed(() => pendingCommitIso.value ?? selectedIso.value);
const hiddenIso = vueComputed(() => effectiveIso.value);
const currentDraft = vueComputed(() => draft.value ?? effectiveIso.value);
const displayedValue = vueComputed(() => (editing.value || bad.value ? currentDraft.value : formatShort(currentDraft.value)));
const effectiveError = vueComputed(() => props.error || (bad.value ? INVALID_MESSAGE : undefined));

function syncNativeValidity(rawDraft: string = currentDraft.value): void {
  const inputEl = rootEl.value?.querySelector<HTMLInputElement>("input.j3-text-field-input");
  if (!inputEl) return;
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
  if (popOpen.value) {
    showMonth();
    scheduleMidnightRefresh();
  }
  syncNativeValidity();
  bindSubmitTarget();
});

watch(
  [() => props.error, () => props.min, () => props.max, () => model.value, isDisabled, isRequired, () => props.readonly, bad, draft, formAttr],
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

function commit(keepEditing = false): void {
  if (isDisabled.value || props.readonly) return;
  if (!keepEditing) editing.value = false;
  const normalized = normalizeInput(currentDraft.value);
  const valid = normalized === "" || parseIso(normalized) !== null;
  bad.value = !valid;
  emit("validity", valid);
  if (valid) {
    draft.value = undefined;
    if (hiddenInput.value) hiddenInput.value.value = normalized;
    if (model.value === normalized) {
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
  // Clearing via the clear × button commits "" immediately even while focused or unfocused;
  // ordinary typing/backspacing keeps the draft uncommitted until Enter or blur.
  if (next === "" && cleared) {
    commit(editing.value);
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
    const normalized = normalizeInput(effectiveIso.value);
    const valid = normalized === "" || parseIso(normalized) !== null;
    bad.value = !valid;
    emit("validity", valid);
    syncNativeValidity(normalized);
  }
}

function onInputKeydown(event: KeyboardEvent): void {
  if (event.isComposing || event.key === "Process") return;
  if (isDisabled.value || props.readonly) return;
  const settledAccepted = settleFinishedReset();
  if (event.key === "Enter") {
    if (settledAccepted && draft.value === undefined) return;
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

interface CalendarDay {
  iso: string;
  day: number;
  weekday: string;
  enabled: boolean;
}

const monthLabel = vueComputed(() =>
  viewMonth.value.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }),
);

const firstColumn = vueComputed(() => ((viewMonth.value.getUTCDay() + 6) % 7) + 1);

const canStepPrev = vueComputed(() => viewMonth.value.getUTCFullYear() > MIN_YEAR || viewMonth.value.getUTCMonth() > 0);
const canStepNext = vueComputed(() => viewMonth.value.getUTCFullYear() < MAX_YEAR || viewMonth.value.getUTCMonth() < 11);

const monthDays = vueComputed<CalendarDay[]>(() => {
  const year = viewMonth.value.getUTCFullYear();
  const month = viewMonth.value.getUTCMonth();
  const inYearDomain = year >= MIN_YEAR && year <= MAX_YEAR;
  const count = civilDate(year, month + 1, 0).getUTCDate();
  const firstDow = viewMonth.value.getUTCDay();
  const out: CalendarDay[] = [];
  for (let i = 0; i < count; i += 1) {
    const iso = formatIso(civilDate(year, month, i + 1));
    out.push({
      iso,
      day: i + 1,
      weekday: WEEKDAYS[(firstDow + 6 + i) % 7],
      enabled: inYearDomain && inRange(iso),
    });
  }
  return out;
});

const rovingDayIso = vueComputed<string | null>(() => {
  const days = monthDays.value;
  if (focusedDayIso.value && days.some((d) => d.iso === focusedDayIso.value && d.enabled)) {
    return focusedDayIso.value;
  }
  const normalizedDraft = normalizeInput(currentDraft.value);
  const activeIso = (parseIso(normalizedDraft, true) ? normalizedDraft : "") || selectedIso.value;
  if (activeIso && days.some((d) => d.iso === activeIso && d.enabled)) {
    return activeIso;
  }
  return days.find((d) => d.enabled)?.iso ?? null;
});

function stepMonth(delta: number): void {
  const cur = viewMonth.value;
  const next = civilDate(cur.getUTCFullYear(), cur.getUTCMonth() + delta, 1);
  const nextYear = next.getUTCFullYear();
  if (nextYear < MIN_YEAR || nextYear > MAX_YEAR) return;
  viewMonth.value = next;
  focusedDayIso.value = null;
}

function pick(iso: string, close: () => void): void {
  if (isDisabled.value || props.readonly) return;
  draft.value = iso;
  commit(false);
  close();
}

function pickToday(close: () => void): void {
  const live = formatIso(todayLocalCivil());
  todayIso.value = live;
  if (!inRange(live)) return;
  pick(live, close);
}

function focusDayButton(iso: string | null): void {
  if (!iso) return;
  const idx = monthDays.value.findIndex((d) => d.iso === iso);
  if (idx < 0) return;
  focusedDayIso.value = iso;
  daysEl.value?.querySelectorAll<HTMLButtonElement>("button.j3-date-picker-day")?.[idx]?.focus();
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
      const boundary = delta > 0
        ? [...days].reverse().find((d) => d.enabled)
        : days.find((d) => d.enabled);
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
    data-j3-cmp="J3DatePicker"
    :data-j3-selectable="String(selectable)"
    v-bind="rootAttrs"
    @click.capture="onRootClickCapture"
    @click="onRootClickBubble"
    @input.capture="onRootInputCapture"
  >
    <input
      v-if="formName"
      ref="hiddenInput"
      type="hidden"
      :name="formName"
      :form="formAttr"
      :value="hiddenIso"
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
      :clearable="Boolean(selectedIso)"
      :error="effectiveError"
      :selectable="selectable"
      @update:model-value="onTextFieldUpdate"
    >
      <template #suffix>
        <J3Popover
          label="Calendar"
          :open="popOpen"
          :disabled="isDisabled || readonly"
          :selectable="selectable"
          @update:open="setPopOpen"
        >
          <template #trigger="{ toggle, open: isPopOpen }">
            <button
              type="button"
              class="j3-date-picker-trigger"
              aria-label="Choose date"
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
            <div :id="dialogId" role="dialog" aria-label="Calendar" class="j3-date-picker-dialog">
              <div class="j3-date-picker-cal">
                <div class="j3-date-picker-head">
                  <J3Button aria-label="Previous month" :disabled="!canStepPrev" @click="stepMonth(-1)">‹</J3Button>
                  <span class="j3-date-picker-month" aria-live="polite">{{ monthLabel }}</span>
                  <J3Button aria-label="Next month" :disabled="!canStepNext" @click="stepMonth(1)">›</J3Button>
                </div>
                <div ref="daysEl" class="j3-date-picker-days">
                  <small v-for="weekday in WEEKDAYS" :key="weekday">{{ weekday }}</small>
                  <button
                    v-for="(day, idx) in monthDays"
                    :key="day.iso"
                    type="button"
                    class="j3-date-picker-day"
                    :disabled="!day.enabled"
                    :aria-label="day.iso"
                    v-bind="{ 'data-day': day.weekday }"
                    :aria-pressed="day.iso === selectedIso ? 'true' : 'false'"
                    :tabindex="day.iso === rovingDayIso ? 0 : -1"
                    :style="idx === 0 ? { gridColumnStart: firstColumn } : undefined"
                    @focus="focusedDayIso = day.iso"
                    @click="pick(day.iso, close)"
                    @keydown="onDayKeydown($event, idx)"
                  >{{ day.day }}</button>
                </div>
              </div>
              <div class="j3-date-picker-footer">
                <J3Button variant="tertiary" @click="pick('', close)">All</J3Button>
                <J3Button :disabled="!inRange(todayIso)" @click="pickToday(close)">Today</J3Button>
              </div>
            </div>
          </template>
        </J3Popover>
      </template>
    </J3TextField>

    <DatePickerTimeFieldBoundary v-if="time !== undefined">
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
  </div>
</template>
