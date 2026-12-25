<script setup lang="ts">
import { computed, onUnmounted, ref, useModel, useTemplateRef, watch, watchPostEffect } from "vue";
import { useSelectable } from "../config";
import {
  gridPoint, groupDraft, numberFieldDefaults, numberText, ungroup,
  type J3NumberFieldEvents, type J3NumberFieldProps, type J3NumberFieldSlots,
} from "../metadata/number-field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import J3Icon from "./J3Icon.vue";

export type { J3NumberFieldProps } from "../metadata/number-field";

// A typed draft stays local until it lands on the grid. An explicit step replaces a bad
// draft from the model, while Enter or blur keeps the draft and describes the problem.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3NumberFieldProps>(), numberFieldDefaults);
const emit = defineEmits<J3NumberFieldEvents>();
const slots = defineSlots<J3NumberFieldSlots>();
const selectable = useSelectable("content", () => props.selectable);
const attrs = useControlAttrs();
const box = useTemplateRef<HTMLDivElement>("box");
const input = useTemplateRef<HTMLInputElement>("input");
const plainInput = useTemplateRef<HTMLInputElement>("plainInput");
// A form gets the plain number from a hidden input under the app's name; the visible one shows 1,234 and −5.
const formName = computed(() => attrs.control.value.name as string | undefined);
const formId = computed(() => attrs.control.value.form as string | undefined);

// v-model as defineModel does it: a bound value follows the parent, an unbound one keeps its own.
const model = useModel(props, "modelValue");
const value = computed(() => model.value ?? props.min);
const configurationError = computed(() => {
  if (!Number.isFinite(props.min) || !Number.isFinite(props.max)) return "Bounds must be finite.";
  if (props.min > props.max) return "Minimum must not exceed maximum.";
  if (!Number.isFinite(props.step) || props.step <= 0) return "Step must be a positive number.";
});
const point = (text: string, steps: number | "end" = 0) =>
  configurationError.value ? undefined : gridPoint(props.min, props.max, props.step, text, steps);
const draft = ref(numberText(value.value));
const problem = ref(false);
const read = computed(() => point(draft.value));
const valid = computed(() => read.value !== undefined);
const plain = computed(() => ungroup(read.value === undefined ? draft.value : numberText(read.value)));
const decimal = computed(() => !Number.isInteger(props.min) || !Number.isInteger(props.step));
const digits = computed(() => {
  const places = Math.max(...[props.min, props.step].map(n => numberText(n).split(".")[1]?.length ?? 0));
  return Math.max(...[props.min, props.max].map(n => numberText(n).split(".")[0].length)) + (places ? places + 1 : 0);
});
const rangeMessage = computed(() => `Enter ${numberText(props.min)} to ${numberText(props.max)}${props.step !== 1 ? ` in steps of ${numberText(props.step)}` : ""}.`);
const message = computed(() => configurationError.value ?? (problem.value && !valid.value ? rangeMessage.value : props.error));
const wiring = useFieldControl({
  get label() { return props.label; },
  get disabled() { return props.disabled; },
  get required() { return props.required; },
  get error() { return message.value; },
}, "J3NumberField");
const locked = computed(() => wiring.value.disabled || props.readonly || Boolean(configurationError.value));

function syncNative(el: HTMLInputElement | null = input.value) {
  if (!el) return;
  if (el.value !== draft.value) el.value = draft.value;
  el.setCustomValidity(configurationError.value ?? (valid.value ? "" : rangeMessage.value));
  if (plainInput.value) plainInput.value.value = plain.value;
}
watch(input, el => syncNative(el), { flush: "sync" });
watch(box, (el, _, onCleanup) => {
  if (!el) return;
  el.addEventListener("input", typed, true);
  onCleanup(() => el.removeEventListener("input", typed, true));
}, { flush: "sync" });
watch(value, next => {
  // A parent echo must leave the sign and decimal point intact while typing e.g. −0.3.
  if (next !== read.value) draft.value = numberText(next);
  problem.value = false;
});
watch([draft, valid, configurationError, rangeMessage], () => syncNative());
watch(valid, (next, previous) => {
  // Emit post-flush after every field's pre-flush model/validity sync and DOM patch have settled.
  if (next !== previous) emit("validity", next);
}, { flush: "post" });

let before: string | undefined;
let eraseBack = false;
let resetTask: ReturnType<typeof setTimeout> | undefined;
function remember(event: InputEvent) {
  const target = event.target as HTMLInputElement;
  before = target.value;
  eraseBack = event.inputType === "deleteContentBackward" && target.selectionStart === target.selectionEnd;
}
function typed(event: Event) {
  if (event.target !== input.value) return;
  const target = event.target as HTMLInputElement;
  if (locked.value) { target.value = draft.value; return; }
  clearTimeout(resetTask);
  draft.value = /^[−-]?[\d,]*(?:\.\d*)?$/.test(target.value) ? groupDraft(target, before, eraseBack) : target.value;
  syncNative(target);
  if (read.value !== undefined) { model.value = read.value; problem.value = false; }
}
function validate() {
  problem.value = !valid.value;
  if (valid.value) draft.value = numberText(value.value);
}
function set(next: number | undefined) {
  if (locked.value || next === undefined) return;
  draft.value = numberText(next);
  problem.value = false;
  syncNative();
  model.value = next;
}
// A native reset only empties the visible text. The field writes its value back, which is also the app's own answer to
// the reset, and never changes the model itself. Capture and the task let every listener act first;
// text typed before the task runs is newer than the reset and stays.
watchPostEffect(onCleanup => {
  const root = input.value?.getRootNode();
  if (!root) return;
  function reset(event: Event) {
    const form = input.value?.form;
    // A scripted "reset" event resets nothing.
    if (!form || event.target !== form || !event.isTrusted) return;
    resetTask = setTimeout(() => {
      if (event.defaultPrevented || !input.value) return;
      draft.value = numberText(value.value);
      problem.value = false;
      syncNative();
    });
  }
  root.addEventListener("reset", reset, true);
  onCleanup(() => root.removeEventListener("reset", reset, true));
});
// A stepper is available exactly when one step in its direction changes the value that way.
function canStep(direction: number) {
  const next = point(numberText(value.value), direction);
  return !locked.value && next !== undefined && direction * (next - value.value) > 0;
}
function adjust(direction: number, large = false) {
  set(point(numberText(value.value), direction * (large ? 10 : 1)));
}
function wheel(event: WheelEvent) {
  if (locked.value || event.ctrlKey || event.shiftKey || !event.deltaY) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || !(event.currentTarget as HTMLElement).matches(":focus-within")) return;
  event.preventDefault();
  adjust(event.deltaY < 0 ? 1 : -1);
}
const STEPS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
function key(event: KeyboardEvent) {
  if (locked.value || event.isComposing) return;
  if (event.key === "Enter") { validate(); return; }
  const steps = STEPS[event.key];
  if (event.key === "Home") set(props.min);
  else if (event.key === "End") set(point(numberText(props.max), "end"));
  else if (steps) adjust(steps, event.shiftKey && Math.abs(steps) === 1);
  else return;
  event.preventDefault();
}

// Holding a stepper repeats after 400 ms every 80 ms (field.number); a press that repeated adds no extra click step.
let timer: ReturnType<typeof setTimeout> | undefined;
let repeated = false;
let suppressClick = false;
function stop() {
  clearTimeout(timer);
  repeated = false;
}
function release() {
  suppressClick = repeated;
  stop();
}
function hold(event: PointerEvent, direction: number) {
  if (event.button !== 0 || locked.value) return;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  suppressClick = false;
  const tick = () => {
    repeated = true;
    adjust(direction, event.shiftKey);
    if (canStep(direction)) timer = setTimeout(tick, 80);
  };
  stop();
  timer = setTimeout(tick, 400);
}
function press(event: MouseEvent, direction: number) {
  if (!suppressClick || !event.detail) adjust(direction, event.shiftKey);
  suppressClick = false;
}
onUnmounted(stop);

const steppers = computed(() => [
  { direction: -1, icon: "minus", verb: "Decrease", part: "decrease", off: !canStep(-1) },
  { direction: 1, icon: "plus", verb: "Increase", part: "increase", off: !canStep(1) },
]);

defineExpose({ focus: () => input.value?.focus(), increment: () => adjust(1), decrement: () => adjust(-1) });
</script>

<template>
  <div
    class="j3-number-field"
    data-j3-cmp="J3NumberField"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <label v-if="!wiring.inField && label" class="j3-number-field-label" :for="wiring.id">{{ label }}</label>
    <div
      ref="box"
      @wheel="wheel"
      :class="['j3-number-field-box', {
        'j3-number-field-box--invalid': wiring.invalid,
        'j3-number-field-box--disabled': wiring.disabled,
      }]"
    >
      <span v-if="slots.prefix" class="j3-number-field-addon"><slot name="prefix" /></span>
      <button
        type="button"
        tabindex="-1"
        :class="['j3-number-field-step', `j3-number-field-step--${steppers[0].part}`]"
        v-bind="wiring.action(steppers[0].part, steppers[0].verb)"
        :disabled="steppers[0].off"
        @pointerdown="hold($event, steppers[0].direction)"
        @pointerup="release"
        @pointercancel="stop"
        @lostpointercapture="stop"
        @click="press($event, steppers[0].direction)"
      >
        <J3Icon class="j3-number-field-glyph" :name="steppers[0].icon" :size="18" />
      </button>
      <input
        ref="input"
        class="j3-number-field-input"
        v-bind="attrs.control.value"
        :id="wiring.id"
        :name="undefined"
        type="text"
        :inputmode="decimal ? 'decimal' : 'numeric'"
        enterkeyhint="done"
        :role="configurationError ? undefined : 'spinbutton'"
        :aria-valuemin="configurationError ? undefined : min"
        :aria-valuemax="configurationError ? undefined : max"
        :aria-valuenow="configurationError ? undefined : read ?? value"
        :aria-valuetext="configurationError || valid ? undefined : draft"
        :aria-invalid="wiring.invalid || undefined"
        :aria-describedby="wiring.describedBy"
        :style="{ width: `calc(${digits}ch + 16px)` }"
        :value="draft"
        :disabled="wiring.disabled"
        :readonly="readonly"
        :required="wiring.required || undefined"
        @beforeinput="remember"
        @invalid="validate"
        @blur="validate"
        @keydown="key"
      />
      <button
        type="button"
        tabindex="-1"
        :class="['j3-number-field-step', `j3-number-field-step--${steppers[1].part}`]"
        v-bind="wiring.action(steppers[1].part, steppers[1].verb)"
        :disabled="steppers[1].off"
        @pointerdown="hold($event, steppers[1].direction)"
        @pointerup="release"
        @pointercancel="stop"
        @lostpointercapture="stop"
        @click="press($event, steppers[1].direction)"
      >
        <J3Icon class="j3-number-field-glyph" :name="steppers[1].icon" :size="18" />
      </button>
      <span v-if="slots.suffix" class="j3-number-field-addon"><slot name="suffix" /></span>
    </div>
    <input v-if="formName" ref="plainInput" type="hidden" :name="formName" :form="formId" :value="plain" :disabled="wiring.disabled" />
    <span v-if="message" :id="wiring.errorId" class="j3-number-field-error" role="alert"><span aria-hidden="true">× </span>{{ message }}</span>
  </div>
</template>
