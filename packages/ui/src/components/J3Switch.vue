<script setup lang="ts">
import { computed, useId, useModel } from "vue";
import { useSelectable } from "../config";
import { switchDefaults, type J3SwitchEvents, type J3SwitchProps } from "../metadata/choice";
import { useField, useFieldsetDisabled } from "../primitives/field";

export type { J3SwitchProps } from "../metadata/choice";

// Every attribute goes to the switch button. While loading, a polite status named Saving sits beside it, outside its
// aria-busy subtree, as J3TextField's busy arc announces Checking; it leaves when loading ends.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3SwitchProps>(), switchDefaults);
defineEmits<J3SwitchEvents>();
const selectable = useSelectable("chrome", () => props.selectable);
const labelId = `${useId()}-label`;
// Inside a J3Field the switch takes the field's id (its label's for names it), describing line, invalid, required and
// disabled state.
const field = useField();
const fieldsetDisabled = useFieldsetDisabled();
const disabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field?.value.disabled));
// v-model as defineModel does it: a bound value follows the parent, an unbound switch keeps its own.
const model = useModel(props, "modelValue");

function toggle(): void {
  if (!props.loading && !disabled.value) model.value = !model.value;
}
</script>

<template>
  <button
    v-bind="$attrs"
    :id="field?.id ?? ($attrs.id as string | undefined)"
    type="button"
    class="j3-switch"
    role="switch"
    data-j3-cmp="J3Switch"
    :data-j3-selectable="String(selectable)"
    :aria-checked="model"
    :aria-busy="loading ? 'true' : undefined"
    :aria-invalid="field?.invalid ? 'true' : undefined"
    :aria-describedby="field?.describedBy ?? ($attrs['aria-describedby'] as string | undefined)"
    :aria-required="field?.required ? 'true' : undefined"
    :aria-labelledby="field && label ? `${field.labelId} ${labelId}` : ($attrs['aria-labelledby'] as string | undefined)"
    :disabled="disabled"
    @click="toggle"
  >
    <span class="j3-switch-track" aria-hidden="true"><i class="j3-switch-thumb" /></span>
    <span v-if="label" :id="labelId" class="j3-switch-label">{{ label }}</span>
  </button>
  <span v-if="loading" class="j3-switch-status" role="status" aria-label="Saving"></span>
</template>
