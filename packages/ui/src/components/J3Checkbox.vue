<script setup lang="ts">
import { computed, useId } from "vue";
import { useSelectable } from "../config";
import { checkboxDefaults, type J3CheckboxEvents, type J3CheckboxProps, type J3CheckboxSlots } from "../metadata/choice";
import { useField, useFieldsetDisabled } from "../primitives/field";

export type { J3CheckboxProps } from "../metadata/choice";

const props = withDefaults(defineProps<J3CheckboxProps>(), checkboxDefaults);
const emit = defineEmits<J3CheckboxEvents>();
defineSlots<J3CheckboxSlots>();
const selectable = useSelectable("chrome", () => props.selectable);
// useId is the same on the server and the client, so the error and label ids hydrate unchanged.
const own = useId();
const ids = { label: `${own}-label`, error: `${own}-error` };
// Inside a J3Field the box takes the field's id (its label's for names it), describing line, invalid, required and
// disabled state; its own error, when set, describes it instead.
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const disabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value.disabled));
const invalid = computed(() => Boolean(props.error) || Boolean(field?.value.invalid));
const describedBy = computed(() => (props.error ? ids.error : field?.value.describedBy));
const required = computed(() => props.required || Boolean(field?.value.required));
const on = computed(() => props.indeterminate || props.modelValue);

function toggle(): void {
  if (!props.readonly && !disabled.value) emit("update:modelValue", !props.modelValue);
}
</script>

<template>
  <div class="j3-checkbox" data-j3-cmp="J3Checkbox" :data-j3-selectable="String(selectable)">
    <button
      :id="field?.id"
      type="button"
      class="j3-checkbox-control"
      role="checkbox"
      :aria-checked="indeterminate ? 'mixed' : modelValue"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedBy"
      :aria-required="required ? 'true' : undefined"
      :aria-readonly="readonly ? 'true' : undefined"
      :aria-labelledby="field && ($slots.default || label) ? `${field.labelId} ${ids.label}` : undefined"
      :disabled="disabled"
      @click="toggle"
    >
      <span class="j3-checkbox-box">
        <svg v-if="on" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path :d="indeterminate ? 'M3 8H13' : 'M3 8.4L6.3 11.7L13 4.3'" stroke="currentColor" stroke-width="2" stroke-linecap="square" fill="none" />
        </svg>
      </span>
      <span v-if="$slots.default || label" :id="ids.label" class="j3-checkbox-label"><slot>{{ label }}</slot></span>
    </button>
    <span v-if="error" :id="ids.error" class="j3-checkbox-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
