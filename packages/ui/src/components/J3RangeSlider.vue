<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useModel, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import {
  clampRange, formatRangePair, formatRangeValue, isRangeHandleDisabled, rangeBounds, rangeKeyTarget, rangePercent, rangeSliderDefaults, snapRange,
  type J3RangeSliderEvents, type J3RangeSliderMethods, type J3RangeSliderProps,
} from "../metadata/range";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";

export type { J3RangeSliderProps } from "../metadata/range";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3RangeSliderProps>(), rangeSliderDefaults);
defineEmits<J3RangeSliderEvents>();
const rawAttrs = useAttrs();
const attrs = useControlAttrs();
const selectable = useSelectable("content", () => props.selectable);
const track = useTemplateRef<HTMLDivElement>("track");
const minThumb = useTemplateRef<HTMLButtonElement>("minThumb");
const maxThumb = useTemplateRef<HTMLButtonElement>("maxThumb");
const topThumb = ref<0 | 1>(1);
const pointerFocusedThumb = ref<0 | 1 | null>(null);

const wiring = useFieldControl({
  get label() { return props.label; },
  get disabled() { return props.disabled; },
  get required() { return props.required; },
  get error() { return props.error; },
}, "J3RangeSlider");

const model = useModel(props, "modelValue");
const bounds = computed(() => rangeBounds(props.min, props.max));
const values = computed<[number, number]>(() => {
  const [min, max] = bounds.value;
  const raw = model.value;
  const low = clampRange(raw ? raw[0] : 25, min, max);
  const high = clampRange(raw ? raw[1] : 75, low, max);
  return [low, high];
});
const locked = computed(() => wiring.value.disabled || props.readonly);
const minPercent = computed(() => rangePercent(values.value[0], bounds.value[0], bounds.value[1]));
const maxPercent = computed(() => rangePercent(values.value[1], bounds.value[0], bounds.value[1]));
const readout = computed(() => formatRangePair(values.value[0], values.value[1], props.unit));
const minValueText = computed(() => formatRangeValue(values.value[0], props.unit));
const maxValueText = computed(() => formatRangeValue(values.value[1], props.unit));
const maxId = computed(() => `${wiring.value.id}-max`);
const requiredId = computed(() => `${wiring.value.id}-required`);
const describedBy = computed(() =>
  [wiring.value.describedBy, wiring.value.required ? requiredId.value : undefined].filter(Boolean).join(" ") || undefined,
);

const thumbAttrs = computed(() => {
  const { "aria-label": _label, "aria-labelledby": _labelledBy, "aria-required": _required, ...rest } = attrs.control.value;
  void _label; void _labelledBy; void _required;
  return rest;
});

function thumbNaming(index: 0 | 1): { "aria-label": string; "aria-labelledby"?: string } {
  const suffix = index === 0 ? "minimum" : "maximum";
  const thumbId = index === 0 ? wiring.value.id : maxId.value;
  const extLabel = typeof rawAttrs["aria-label"] === "string" ? rawAttrs["aria-label"].trim() : "";
  const extRefs = typeof rawAttrs["aria-labelledby"] === "string" ? rawAttrs["aria-labelledby"].trim() : "";
  const refs = extRefs || (!extLabel ? wiring.value.labelId : undefined);
  if (refs) {
    return { "aria-label": suffix, "aria-labelledby": `${refs} ${thumbId}` };
  }
  const base = extLabel || props.label?.trim() || "";
  return { "aria-label": base ? `${base} ${suffix}` : (index === 0 ? "Minimum" : "Maximum") };
}

const minNaming = computed(() => thumbNaming(0));
const maxNaming = computed(() => thumbNaming(1));

function isLocked(): boolean {
  return locked.value || isRangeHandleDisabled(minThumb.value) || isRangeHandleDisabled(maxThumb.value);
}

function set(index: 0 | 1, next: number) {
  if (isLocked()) return;
  const [min, max] = bounds.value;
  const [low, high] = values.value;
  const lower = index === 0 ? min : low;
  const upper = index === 0 ? high : max;
  const snapped = snapRange(next, min, props.step, lower, upper);
  topThumb.value = index;
  model.value = index === 0 ? [snapped, high] : [low, snapped];
}

function valueAtPointer(event: PointerEvent): number | undefined {
  const el = track.value;
  if (!el) return undefined;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0) return undefined;
  const [min, max] = bounds.value;
  return min + ((event.clientX - rect.left) / rect.width) * (max - min);
}

function chooseThumb(event: PointerEvent, x: number): 0 | 1 {
  const [low, high] = values.value;
  const [min, max] = bounds.value;
  if (low === high) {
    if (x > low) return 1;
    if (x < low) return 0;
    if (low <= min) return 1;
    if (high >= max) return 0;
    return topThumb.value;
  }
  if (event.target === minThumb.value) return 0;
  if (event.target === maxThumb.value) return 1;
  return x > (low + high) / 2 ? 1 : 0;
}

function clearPointerFocus(index: 0 | 1) {
  if (pointerFocusedThumb.value === index) pointerFocusedThumb.value = null;
}

function key(index: 0 | 1, event: KeyboardEvent) {
  pointerFocusedThumb.value = null;
  if (isLocked()) return;
  const [min, max] = bounds.value;
  const [low, high] = values.value;
  const lower = index === 0 ? min : low;
  const upper = index === 0 ? high : max;
  const target = rangeKeyTarget(event, values.value[index], min, props.step, lower, upper);
  if (target === undefined) return;
  event.preventDefault();
  topThumb.value = index;
  model.value = index === 0 ? [target, high] : [low, target];
}

// One pointer drag at a time (field.range, v1.38 useDrag): picks the nearer handle, keeps it on top,
// captures pointer moves outside the track, and restores the raw pre-drag model tuple on Escape or pointercancel.
let endDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;
let focusTimer: ReturnType<typeof setTimeout> | undefined;

function startDrag(event: PointerEvent) {
  if (event.button !== 0 || isLocked() || endDrag) return;
  const node = track.value;
  if (!node) return;
  const initialX = valueAtPointer(event);
  if (initialX === undefined) return;
  const active = chooseThumb(event, initialX);
  const targetThumb = active === 0 ? minThumb.value : maxThumb.value;
  const id = event.pointerId;
  const before: [number, number] = model.value && Number.isFinite(model.value[0]) && Number.isFinite(model.value[1])
    ? [model.value[0], model.value[1]]
    : [values.value[0], values.value[1]];
  topThumb.value = active;
  node.setPointerCapture?.(id);
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    const x = valueAtPointer(ev);
    if (x !== undefined) set(active, x);
  };
  const up = (ev: PointerEvent) => { if (ev.pointerId === id) endDrag?.("commit"); };
  const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) endDrag?.("cancel"); };
  const lost = (ev: PointerEvent) => { if (ev.pointerId === id) endDrag?.("lost"); };
  const escape = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    endDrag?.("cancel");
  };
  endDrag = (reason) => {
    endDrag = undefined;
    node.removeEventListener("pointermove", move);
    node.removeEventListener("pointerup", up);
    node.removeEventListener("pointercancel", cancel);
    node.removeEventListener("lostpointercapture", lost);
    window.removeEventListener("keydown", escape, true);
    if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
    if (reason === "cancel") model.value = before;
  };
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", cancel);
  node.addEventListener("lostpointercapture", lost);
  window.addEventListener("keydown", escape, true);
  // Explicitly focus the chosen handle on every accepted pointerdown (including direct thumb clicks, so Safari focuses it),
  // using pointer focus modality so keyboard A14 focus-visible rings stay suppressed on pointer presses.
  clearTimeout(focusTimer);
  pointerFocusedThumb.value = active;
  if (event.pointerType !== "mouse") {
    targetThumb?.focus({ preventScroll: true });
  } else {
    focusTimer = setTimeout(() => {
      pointerFocusedThumb.value = active;
      targetThumb?.focus({ preventScroll: true });
    }, 0);
  }
  set(active, initialX);
}

onBeforeUnmount(() => {
  clearTimeout(focusTimer);
  endDrag?.("lost");
});

defineExpose<J3RangeSliderMethods>({
  focus: (thumb = "min") => (thumb === "max" ? maxThumb.value : minThumb.value)?.focus(),
});
</script>

<template>
  <div
    :class="['j3-range-slider', {
      'j3-range-slider--disabled': wiring.disabled,
      'j3-range-slider--readonly': readonly,
      'j3-range-slider--has-error': Boolean(error),
      'j3-range-slider--in-field': wiring.inField,
    }]"
    data-j3-cmp="J3RangeSlider"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <span v-if="!wiring.inField && label" class="j3-range-slider-name">{{ label }}</span>
    <div ref="track" class="j3-range-slider-track" @pointerdown="startDrag">
      <i class="j3-range-slider-fill" aria-hidden="true" :style="{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }" />
      <button
        ref="minThumb"
        type="button"
        :class="['j3-range-slider-thumb', 'j3-range-slider-thumb--min', { 'j3-range-slider-thumb--top': topThumb === 0 }]"
        role="slider"
        v-bind="{ ...thumbAttrs, 'data-j3-pointer-focus': pointerFocusedThumb === 0 ? '' : undefined }"
        :id="wiring.id"
        :disabled="wiring.disabled"
        :aria-label="minNaming['aria-label']"
        :aria-labelledby="minNaming['aria-labelledby']"
        :aria-valuemin="bounds[0]"
        :aria-valuemax="values[1]"
        :aria-valuenow="values[0]"
        :aria-valuetext="minValueText"
        :aria-readonly="readonly ? 'true' : undefined"
        :aria-invalid="wiring.invalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        :style="{ left: `${minPercent}%` }"
        @blur="clearPointerFocus(0)"
        @keydown="key(0, $event)"
      />
      <button
        ref="maxThumb"
        type="button"
        :class="['j3-range-slider-thumb', 'j3-range-slider-thumb--max', { 'j3-range-slider-thumb--top': topThumb === 1 }]"
        role="slider"
        v-bind="{ ...thumbAttrs, 'data-j3-pointer-focus': pointerFocusedThumb === 1 ? '' : undefined }"
        :id="maxId"
        :disabled="wiring.disabled"
        :aria-label="maxNaming['aria-label']"
        :aria-labelledby="maxNaming['aria-labelledby']"
        :aria-valuemin="values[0]"
        :aria-valuemax="bounds[1]"
        :aria-valuenow="values[1]"
        :aria-valuetext="maxValueText"
        :aria-readonly="readonly ? 'true' : undefined"
        :aria-invalid="wiring.invalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        :style="{ left: `${maxPercent}%` }"
        @blur="clearPointerFocus(1)"
        @keydown="key(1, $event)"
      />
    </div>
    <output class="j3-range-slider-output" :for="`${wiring.id} ${maxId}`">{{ readout }}</output>
    <span v-if="error" :id="wiring.errorId" class="j3-range-slider-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <span v-if="wiring.required" :id="requiredId" class="j3-range-slider-sr">Required</span>
  </div>
</template>
