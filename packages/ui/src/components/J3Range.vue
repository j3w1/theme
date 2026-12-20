<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useModel, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import {
  clampRange, formatRangeValue, isRangeHandleDisabled, rangeBounds, rangeDefaults, rangeKeyTarget, rangePercent, snapRange,
  type J3RangeEvents, type J3RangeMethods, type J3RangeProps,
} from "../metadata/range";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";

export type { J3RangeProps } from "../metadata/range";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3RangeProps>(), rangeDefaults);
defineEmits<J3RangeEvents>();
const rawAttrs = useAttrs();
const attrs = useControlAttrs();
const selectable = useSelectable("content", () => props.selectable);
const track = useTemplateRef<HTMLDivElement>("track");
const thumb = useTemplateRef<HTMLButtonElement>("thumb");
const pointerFocused = ref(false);

const wiring = useFieldControl({
  get label() { return props.label; },
  get disabled() { return props.disabled; },
  get required() { return props.required; },
  get error() { return props.error; },
}, "J3Range");

const model = useModel(props, "modelValue");
const bounds = computed(() => rangeBounds(props.min, props.max));
const value = computed(() => clampRange(model.value ?? 0, bounds.value[0], bounds.value[1]));
const locked = computed(() => wiring.value.disabled || props.readonly);
const percent = computed(() => rangePercent(value.value, bounds.value[0], bounds.value[1]));
const readout = computed(() => formatRangeValue(value.value, props.unit));
const requiredId = computed(() => `${wiring.value.id}-required`);
const describedBy = computed(() =>
  [wiring.value.describedBy, wiring.value.required ? requiredId.value : undefined].filter(Boolean).join(" ") || undefined,
);

const thumbAttrs = computed(() => {
  const { "aria-label": _label, "aria-labelledby": _labelledBy, "aria-required": _required, ...rest } = attrs.control.value;
  void _label; void _labelledBy; void _required;
  return rest;
});
const ariaLabel = computed(() => {
  const ext = typeof rawAttrs["aria-label"] === "string" && rawAttrs["aria-label"] ? rawAttrs["aria-label"] : undefined;
  if (ext) return ext;
  if (rawAttrs["aria-labelledby"] || wiring.value.inField) return undefined;
  return props.label || undefined;
});
const ariaLabelledBy = computed(() =>
  typeof rawAttrs["aria-labelledby"] === "string" && rawAttrs["aria-labelledby"] ? rawAttrs["aria-labelledby"] : undefined,
);

function isLocked(): boolean {
  return locked.value || isRangeHandleDisabled(thumb.value);
}

function set(next: number) {
  if (isLocked()) return;
  const [low, high] = bounds.value;
  model.value = snapRange(next, low, props.step, low, high);
}

function fromPointer(event: PointerEvent) {
  const el = track.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0) return;
  const [low, high] = bounds.value;
  set(low + ((event.clientX - rect.left) / rect.width) * (high - low));
}

function key(event: KeyboardEvent) {
  pointerFocused.value = false;
  if (isLocked()) return;
  const [low, high] = bounds.value;
  const target = rangeKeyTarget(event, value.value, low, props.step, low, high);
  if (target === undefined) return;
  event.preventDefault();
  model.value = target;
}

// One pointer drag at a time (field.range, v1.38 useDrag): pointer capture keeps moves outside the track;
// Escape or pointercancel restores the raw bound value from before the drag; lost capture keeps the last position.
let endDrag: ((reason: "commit" | "cancel" | "lost") => void) | undefined;
let focusTimer: ReturnType<typeof setTimeout> | undefined;

function startDrag(event: PointerEvent) {
  if (event.button !== 0 || isLocked() || endDrag) return;
  const node = track.value;
  if (!node) return;
  const id = event.pointerId;
  const before: number = typeof model.value === "number" && Number.isFinite(model.value) ? model.value : value.value;
  node.setPointerCapture?.(id);
  const move = (ev: PointerEvent) => { if (ev.pointerId === id) fromPointer(ev); };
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
  // Explicitly focus the handle on every accepted pointerdown (including direct thumb clicks, so Safari focuses it),
  // using pointer focus modality so keyboard A14 focus-visible rings stay suppressed on pointer presses.
  clearTimeout(focusTimer);
  pointerFocused.value = true;
  if (event.pointerType !== "mouse") {
    thumb.value?.focus({ preventScroll: true });
  } else {
    focusTimer = setTimeout(() => {
      pointerFocused.value = true;
      thumb.value?.focus({ preventScroll: true });
    }, 0);
  }
  fromPointer(event);
}

onBeforeUnmount(() => {
  clearTimeout(focusTimer);
  endDrag?.("lost");
});

defineExpose<J3RangeMethods>({ focus: () => thumb.value?.focus() });
</script>

<template>
  <div
    :class="['j3-range', {
      'j3-range--disabled': wiring.disabled,
      'j3-range--readonly': readonly,
      'j3-range--has-error': Boolean(error),
      'j3-range--in-field': wiring.inField,
    }]"
    data-j3-cmp="J3Range"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <span v-if="!wiring.inField && label" class="j3-range-name">{{ label }}</span>
    <div ref="track" class="j3-range-track" @pointerdown="startDrag">
      <i class="j3-range-fill" aria-hidden="true" :style="{ left: '0%', right: `${100 - percent}%` }" />
      <button
        ref="thumb"
        type="button"
        class="j3-range-thumb"
        role="slider"
        v-bind="{ ...thumbAttrs, 'data-j3-pointer-focus': pointerFocused ? '' : undefined }"
        :id="wiring.id"
        :disabled="wiring.disabled"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledBy"
        :aria-valuemin="bounds[0]"
        :aria-valuemax="bounds[1]"
        :aria-valuenow="value"
        :aria-valuetext="readout"
        :aria-readonly="readonly ? 'true' : undefined"
        :aria-invalid="wiring.invalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        :style="{ left: `${percent}%` }"
        @blur="pointerFocused = false"
        @keydown="key"
      />
    </div>
    <output class="j3-range-output" :for="wiring.id">{{ readout }}</output>
    <span v-if="error" :id="wiring.errorId" class="j3-range-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <span v-if="wiring.required" :id="requiredId" class="j3-range-sr">Required</span>
  </div>
</template>
