<script setup lang="ts">
import { computed, useAttrs, useId, useModel } from "vue";
import { useSelectable } from "../config";
import { checkboxDefaults, type J3CheckboxEvents, type J3CheckboxProps, type J3CheckboxSlots } from "../metadata/choice";
import { useField, useFieldsetDisabled } from "../primitives/field";

export type { J3CheckboxProps } from "../metadata/choice";

// Class and style stay on the root; every other attribute goes to the checkbox button, so an aria-label or
// aria-labelledby names the checkbox itself.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3CheckboxProps>(), checkboxDefaults);
defineEmits<J3CheckboxEvents>();
const slots = defineSlots<J3CheckboxSlots>();
const attrs = useAttrs();
const selectable = useSelectable("chrome", () => props.selectable);
// useId is the same on the server and the client, so the error and label ids hydrate unchanged.
const own = useId();
const ids = { label: `${own}-label`, error: `${own}-error` };
// Inside a J3Field the box takes the field's id (its label's for names it), describing line, invalid, required and
// disabled state; its own error, when set, describes it instead.
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const disabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value?.disabled));
const invalid = computed(() => Boolean(props.error) || Boolean(field?.value?.invalid));
const describedBy = computed(() => (props.error ? ids.error : field?.value?.describedBy));
const required = computed(() => props.required || Boolean(field?.value?.required));
// v-model as defineModel does it: a bound value follows the parent, an unbound box keeps its own.
const model = useModel(props, "modelValue");
const on = computed(() => props.indeterminate || model.value);
const bare = computed(() => !slots.default && !props.label);

/** The attributes the button takes: all but class and style, with id, aria-labelledby and aria-describedby merged below. */
function buttonAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, id: _id, "aria-labelledby": _labelledBy, "aria-describedby": _describedBy, ...rest } = attrs;
  void _class; void _style; void _id; void _labelledBy; void _describedBy;
  return rest;
}

function toggle(): void {
  if (!props.readonly && !disabled.value) model.value = !model.value;
}
</script>

<template>
  <div
    class="j3-checkbox"
    :class="[{ 'j3-checkbox--bare': bare }, attrs.class]"
    :style="attrs.style as string | undefined"
    data-j3-cmp="J3Checkbox"
    :data-j3-selectable="String(selectable)"
  >
    <button
      v-bind="buttonAttrs()"
      :id="field?.id ?? (attrs.id as string | undefined)"
      type="button"
      class="j3-checkbox-control"
      role="checkbox"
      :aria-checked="indeterminate ? 'mixed' : model"
      :aria-invalid="invalid ? 'true' : (attrs['aria-invalid'] as 'true' | 'false' | undefined)"
      :aria-describedby="[describedBy, attrs['aria-describedby']].filter(Boolean).join(' ') || undefined"
      :aria-required="required ? 'true' : (attrs['aria-required'] as 'true' | 'false' | undefined)"
      :aria-readonly="readonly ? 'true' : undefined"
      :aria-labelledby="field && ($slots.default || label) ? `${field.labelId} ${ids.label}` : (attrs['aria-labelledby'] as string | undefined)"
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
