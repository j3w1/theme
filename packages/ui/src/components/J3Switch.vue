<script setup lang="ts">
import { computed, useId } from "vue";
import { useSelectable } from "../config";
import { switchDefaults, type J3SwitchEvents, type J3SwitchProps } from "../metadata/choice";
import { useField, useFieldsetDisabled } from "../primitives/field";

export type { J3SwitchProps } from "../metadata/choice";

const props = withDefaults(defineProps<J3SwitchProps>(), switchDefaults);
const emit = defineEmits<J3SwitchEvents>();
const selectable = useSelectable("chrome", () => props.selectable);
const labelId = `${useId()}-label`;
// Inside a J3Field the switch takes the field's id (its label's for names it), describing line, invalid, required and
// disabled state.
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const disabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value.disabled));

function toggle(): void {
  if (!props.loading && !disabled.value) emit("update:modelValue", !props.modelValue);
}
</script>

<template>
  <button
    :id="field?.id"
    type="button"
    class="j3-switch"
    role="switch"
    data-j3-cmp="J3Switch"
    :data-j3-selectable="String(selectable)"
    :aria-checked="modelValue"
    :aria-busy="loading ? 'true' : undefined"
    :aria-invalid="field?.invalid ? 'true' : undefined"
    :aria-describedby="field?.describedBy"
    :aria-required="field?.required ? 'true' : undefined"
    :aria-labelledby="field && label ? `${field.labelId} ${labelId}` : undefined"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="j3-switch-track" aria-hidden="true"><i class="j3-switch-thumb" /></span>
    <span v-if="label" :id="labelId" class="j3-switch-label">{{ label }}</span>
  </button>
</template>
