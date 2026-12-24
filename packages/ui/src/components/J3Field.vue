<script setup lang="ts">
import { computed, useId } from "vue";
import { useSelectable } from "../config";
import { fieldDefaults, fieldIds, type J3FieldControl, type J3FieldProps, type J3FieldSlots } from "../metadata/field";
import { provideField, provideFieldset } from "../primitives/field";

export type { J3FieldControl, J3FieldProps } from "../metadata/field";

const props = withDefaults(defineProps<J3FieldProps>(), fieldDefaults);
defineSlots<J3FieldSlots>();
const selectable = useSelectable("content", () => props.selectable);
// useId is the same on the server and the client, so the label's for and the control's id hydrate unchanged.
const id = useId();
const ids = fieldIds(id);
// Every control inside a disabled field is disabled, also one that does not own the field.
const disabled = provideFieldset(() => props.disabled);
// An error replaces the help: one line under the control, and that line describes it.
const message = computed(() => props.error || props.hint || "");
const control = computed<J3FieldControl>(() => ({
  id,
  labelId: ids.label,
  describedBy: message.value ? ids.message : undefined,
  invalid: Boolean(props.error),
  required: props.required,
  disabled: disabled.value,
}));
provideField(control);
const counted = computed(() => props.max != null);
const count = computed(() => props.count ?? 0);
const over = computed(() => props.max != null && count.value > props.max);

// A radiogroup is not a native label target. Forward the click to its one enabled Tab stop.
function focusGroup(event: MouseEvent) {
  const label = event.currentTarget as HTMLLabelElement;
  if (label.control) return;
  // The owner need not be the first group in the field.
  label.closest(".j3-field")?.querySelector<HTMLElement>(`[role="radiogroup"][id="${id}"] [role="radio"][tabindex="0"]`)?.focus();
}
</script>

<template>
  <div class="j3-field" data-j3-cmp="J3Field" :data-j3-selectable="String(selectable)">
    <div class="j3-field-head">
      <label :id="ids.label" class="j3-field-label" :for="id" @click="focusGroup">{{ label }}<span v-if="required" class="j3-field-required" aria-hidden="true"> *</span></label>
      <small v-if="counted" :class="['j3-field-counter', { 'j3-field-counter--over': over }]" aria-live="polite">{{ count }} / {{ max }}</small>
    </div>
    <slot v-bind="control" />
    <span v-if="error" :id="ids.message" class="j3-field-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <small v-else-if="hint" :id="ids.message" class="j3-field-hint">{{ hint }}</small>
  </div>
</template>
