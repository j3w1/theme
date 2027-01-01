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
import { computed as vueComputed, inject, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  datePickerDefaults,
  type J3DatePickerRuntimeProps,
} from "../metadata/date-picker";
import {
  civilDate,
  closestSelectableBase as closestBase,
  formatIso,
  formatShortDate,
  inMinMax,
  normalizeDateInput,
  parseIso as parseCivilIso,
  todayDate,
  todayLocalCivil,
  type J3DateRangeValue,
} from "../primitives/date-calendar";
import { useField, useFieldsetDisabled } from "../primitives/field";
import J3CalendarGrid from "../primitives/J3CalendarGrid.vue";
import J3Button from "./J3Button.vue";
import J3DateRangePicker from "./J3DateRangePicker.vue";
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
const rangePicker = useTemplateRef<InstanceType<typeof J3DateRangePicker>>("rangePicker");
const rangeModelValue = vueComputed<J3DateRangeValue | undefined>(() =>
  isRangeMode.value && typeof props.modelValue === "object" && props.modelValue !== null
    ? (props.modelValue as J3DateRangeValue)
    : undefined,
);
function onRangeModelUpdate(value: J3DateRangeValue): void {
  emit("update:modelValue", value);
}
function onRangeValidity(valid: boolean): void {
  emit("validity", valid);
}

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

function formatShort(iso: string): string {
  return formatShortDate(iso, mounted.value);
}

const localIso = ref<string>(typeof props.modelValue === "string" ? props.modelValue : "");
const singleModelValue = vueComputed(() => localIso.value);
const draft = ref<string | undefined>(undefined);
const editing = ref(false);
const bad = ref(false);
// In the docs' specimen mode the calendar starts open; J3Popover draws it in place.
const popOpen = ref(inject<boolean>("j3-specimen", false));
const rootEl = useTemplateRef<HTMLDivElement>("rootEl");
const hiddenInput = useTemplateRef<HTMLInputElement>("hiddenInput");
const calendarGrid = useTemplateRef<InstanceType<typeof J3CalendarGrid>>("calendarGrid");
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
  () => (typeof props.modelValue === "string" ? props.modelValue : undefined),
  (next) => {
    if (lastSelfCommit !== undefined && next === lastSelfCommit) {
      lastSelfCommit = undefined;
      pendingCommitIso.value = undefined;
      localIso.value = next ?? "";
      return;
    }
    lastSelfCommit = undefined;
    pendingCommitIso.value = undefined;
    localIso.value = next ?? "";
    draft.value = undefined;
    bad.value = false;
  },
);

watch(popOpen, (shown) => {
  if (!shown) {
    clearMidnightTimer();
    calendarGrid.value?.resetFocus();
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
  [() => props.error, () => props.min, () => props.max, () => singleModelValue.value, isDisabled, isRequired, () => props.readonly, bad, draft, formAttr],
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
    localIso.value = normalized;
    if (hiddenInput.value) hiddenInput.value.value = normalized;
    if (typeof props.modelValue === "string" && props.modelValue === normalized) {
      selfCommitSeq += 1;
      lastSelfCommit = undefined;
      pendingCommitIso.value = undefined;
      emit("update:modelValue", normalized);
    } else {
      const seq = ++selfCommitSeq;
      lastSelfCommit = normalized;
      pendingCommitIso.value = normalized;
      emit("update:modelValue", normalized);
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

const activeDraftIso = vueComputed(() => {
  const normalized = normalizeInput(currentDraft.value);
  return parseIso(normalized, true) ? normalized : "";
});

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

function onTimeUpdate(value: string): void {
  emit("update:time", value);
}

defineExpose({
  focus: () => (isRangeMode.value ? rangePicker.value?.focus() : textField.value?.focus()),
});
</script>

<template>
  <J3DateRangePicker
    v-if="isRangeMode"
    ref="rangePicker"
    v-bind="attrs"
    :model-value="rangeModelValue"
    :label="label"
    :start-placeholder="startPlaceholder"
    :end-placeholder="endPlaceholder"
    :min="min"
    :max="max"
    :disabled-dates="disabledDates"
    :max-span="maxSpan"
    :presets="presets"
    :start-name="startName"
    :end-name="endName"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :error="error"
    :selectable="selectable"
    @update:model-value="onRangeModelUpdate"
    @validity="onRangeValidity"
  />
  <div
    v-else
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
