<script setup lang="ts">
import { computed, onUnmounted, ref, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  groupDraft, highestStep, numberFieldDefaults, numberText, readDraft,
  type J3NumberFieldEvents, type J3NumberFieldProps, type J3NumberFieldSlots,
} from "../metadata/number-field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import J3Icon from "./J3Icon.vue";

export type { J3NumberFieldProps } from "../metadata/number-field";

// v1.38's NumberField.vue on the kit's field wiring: the typed draft stays local until it is a valid whole number in
// range on a step, the keys and the steppers clamp to [min, the highest step], and a bad draft keeps its text and shows
// the range message on blur or Enter, never a silent clamp (field.number). As in v1.38 the wheel never changes the value.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3NumberFieldProps>(), numberFieldDefaults);
const emit = defineEmits<J3NumberFieldEvents>();
const slots = defineSlots<J3NumberFieldSlots>();
const selectable = useSelectable("content", () => props.selectable);
const attrs = useControlAttrs();
const input = useTemplateRef<HTMLInputElement>("input");

// v-model as defineModel does it: a bound value follows the parent, an unbound one keeps its own.
const model = useModel(props, "modelValue");
const value = computed(() => model.value ?? props.min);
const step = computed(() => Math.max(1, Math.floor(props.step) || 1));
const hi = computed(() => highestStep(props.min, props.max, step.value));
const draft = ref(numberText(value.value));
const problem = ref(false);
const read = computed(() => readDraft(draft.value, props.min, props.max, step.value));
const digits = computed(() => Math.max(numberText(props.min).length, numberText(props.max).length));
const rangeMessage = computed(() => `Enter ${numberText(props.min)} to ${numberText(props.max)}${step.value > 1 ? ` in steps of ${step.value}` : ""}.`);
const message = computed(() => problem.value ? rangeMessage.value : props.error);
const wiring = useFieldControl({
  get label() { return props.label; },
  get disabled() { return props.disabled; },
  get required() { return props.required; },
  get error() { return message.value; },
}, "J3NumberField");
const locked = computed(() => wiring.value.disabled || props.readonly);

watch(value, next => { draft.value = numberText(next); problem.value = false; });
watch(() => read.value.valid, valid => emit("validity", valid), { flush: "sync" });

let before: string | undefined;
let eraseBack = false;
function remember(event: InputEvent) {
  const target = event.target as HTMLInputElement;
  before = target.value;
  eraseBack = event.inputType === "deleteContentBackward" && target.selectionStart === target.selectionEnd;
}
function typed(event: Event) {
  const target = event.target as HTMLInputElement;
  draft.value = /^[−-]?[\d,]*$/.test(target.value) ? groupDraft(target, before, eraseBack) : target.value;
  if (read.value.valid) { model.value = read.value.value; problem.value = false; }
}
function validate() {
  problem.value = !read.value.valid;
  if (read.value.valid) draft.value = numberText(value.value);
}
function set(next: number) {
  if (locked.value) return;
  const clamped = Math.min(hi.value, Math.max(props.min, next));
  model.value = clamped;
  draft.value = numberText(clamped);
  problem.value = false;
}
function adjust(direction: number, large = false) {
  set(value.value + step.value * direction * (large ? 10 : 1));
}
const STEPS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
function key(event: KeyboardEvent) {
  if (locked.value || event.isComposing) return;
  if (event.key === "Enter") { validate(); return; }
  const steps = STEPS[event.key];
  if (event.key === "Home") set(props.min);
  else if (event.key === "End") set(hi.value);
  else if (steps) adjust(steps, event.shiftKey && Math.abs(steps) === 1);
  else return;
  event.preventDefault();
}

// Holding a stepper repeats after 400 ms every 80 ms (field.number); a press that repeated adds no extra click step.
let timer: ReturnType<typeof setTimeout> | undefined;
let repeated = false;
function stop() {
  clearTimeout(timer);
}
function hold(event: PointerEvent, direction: number) {
  if (event.button !== 0 || locked.value) return;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  repeated = false;
  const tick = () => {
    repeated = true;
    adjust(direction, event.shiftKey);
    if (direction > 0 ? value.value < hi.value : value.value > props.min) timer = setTimeout(tick, 80);
  };
  stop();
  timer = setTimeout(tick, 400);
}
function press(event: MouseEvent, direction: number) {
  if (!repeated) adjust(direction, event.shiftKey);
}
onUnmounted(stop);

const name = (verb: string) => wiring.value.labelId ? verb : `${verb} ${props.label ?? ""}`.trim();
const steppers = computed(() => [
  { direction: -1, icon: "minus", verb: "Decrease", part: "decrease", off: locked.value || value.value <= props.min },
  { direction: 1, icon: "plus", verb: "Increase", part: "increase", off: locked.value || value.value >= hi.value },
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
        :id="`${wiring.id}-${steppers[0].part}`"
        :aria-label="name(steppers[0].verb)"
        :aria-labelledby="wiring.labelId ? `${wiring.id}-${steppers[0].part} ${wiring.labelId}` : undefined"
        :disabled="steppers[0].off"
        @pointerdown="hold($event, steppers[0].direction)"
        @pointerup="stop"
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
        type="text"
        inputmode="numeric"
        enterkeyhint="done"
        role="spinbutton"
        :aria-valuemin="min"
        :aria-valuemax="max"
        :aria-valuenow="read.valid ? read.value : value"
        :aria-valuetext="read.valid ? undefined : draft"
        :aria-invalid="wiring.invalid || undefined"
        :aria-describedby="wiring.describedBy"
        :style="{ width: `calc(${digits}ch + 16px)` }"
        :value="draft"
        :disabled="wiring.disabled"
        :readonly="readonly"
        :required="wiring.required || undefined"
        @beforeinput="remember"
        @input="typed"
        @blur="validate"
        @keydown="key"
      />
      <button
        type="button"
        tabindex="-1"
        :class="['j3-number-field-step', `j3-number-field-step--${steppers[1].part}`]"
        :id="`${wiring.id}-${steppers[1].part}`"
        :aria-label="name(steppers[1].verb)"
        :aria-labelledby="wiring.labelId ? `${wiring.id}-${steppers[1].part} ${wiring.labelId}` : undefined"
        :disabled="steppers[1].off"
        @pointerdown="hold($event, steppers[1].direction)"
        @pointerup="stop"
        @pointercancel="stop"
        @lostpointercapture="stop"
        @click="press($event, steppers[1].direction)"
      >
        <J3Icon class="j3-number-field-glyph" :name="steppers[1].icon" :size="18" />
      </button>
      <span v-if="slots.suffix" class="j3-number-field-addon"><slot name="suffix" /></span>
    </div>
    <span v-if="message" :id="wiring.errorId" class="j3-number-field-error" role="alert"><span aria-hidden="true">× </span>{{ message }}</span>
  </div>
</template>
