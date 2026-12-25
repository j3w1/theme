<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { textFieldDefaults, type J3TextFieldEvents, type J3TextFieldProps, type J3TextFieldSlots } from "../metadata/text-field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { useTextModel } from "../primitives/text-model";
import J3Icon from "./J3Icon.vue";

export type { J3TextFieldProps, J3TextFieldType, J3TextInputMode, J3TextModelModifiers } from "../metadata/text-field";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3TextFieldProps>(), textFieldDefaults);
const emit = defineEmits<J3TextFieldEvents>();
const slots = defineSlots<J3TextFieldSlots>();
const selectable = useSelectable("content", () => props.selectable);
const wiring = useFieldControl(props, "J3TextField");
const attrs = useControlAttrs();
const input = useTemplateRef<HTMLInputElement>("input");

const { model, value, onInput, onChange, resetDraft } = useTextModel(props);
function clear() {
  resetDraft();
  // Clearing a draft still sends one update when useModel would skip an unchanged empty value.
  if (model.value === "") emit("update:modelValue", "");
  else model.value = "";
  input.value?.focus();
}

defineExpose({ focus: () => input.value?.focus() });

// A field that mounts loading fills its status two frames later, so the status has been in the page empty (#236).
const ready = ref(false);
let frame = 0;
onMounted(() => {
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => { ready.value = true; });
  });
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <div
    class="j3-text-field"
    data-j3-cmp="J3TextField"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <label v-if="!wiring.inField && label" class="j3-text-field-label" :for="wiring.id">{{ label }}</label>
    <div
      :class="['j3-text-field-box', {
        'j3-text-field-box--action': clearable,
        'j3-text-field-box--invalid': wiring.invalid,
        'j3-text-field-box--readonly': readonly,
        'j3-text-field-box--disabled': wiring.disabled,
      }]"
      :aria-busy="loading || undefined"
    >
      <span v-if="slots.prefix" class="j3-text-field-addon j3-text-field-addon--prefix"><slot name="prefix" /></span>
      <input
        ref="input"
        class="j3-text-field-input"
        v-bind="attrs.control.value"
        :id="wiring.id"
        :type="type"
        :value="value"
        :placeholder="placeholder"
        :readonly="readonly"
        :disabled="wiring.disabled"
        :required="wiring.required || undefined"
        :aria-invalid="wiring.invalid || undefined"
        :aria-describedby="wiring.describedBy"
        :autocomplete="autocomplete"
        :name="name"
        :inputmode="inputmode"
        @input="onInput"
        @change="onChange"
        @blur="resetDraft"
      />
      <span v-if="loading" class="j3-text-field-busy" aria-hidden="true"></span>
      <button
        v-if="clearable && value && !readonly && !wiring.disabled"
        type="button"
        class="j3-text-field-clear"
        :id="`${wiring.id}-clear`"
        :aria-label="wiring.labelId ? 'Clear' : `Clear ${label ?? ''}`.trim()"
        :aria-labelledby="wiring.labelId ? `${wiring.id}-clear ${wiring.labelId}` : undefined"
        @pointerdown.prevent
        @click="clear"
      >
        <J3Icon name="close" :size="18" />
      </button>
      <span v-if="slots.suffix" class="j3-text-field-addon j3-text-field-addon--suffix"><slot name="suffix" /></span>
    </div>
    <!-- Always here, outside the aria-busy box, so only its text changes when loading starts and ends (#236). -->
    <span class="j3-text-field-status" role="status">{{ loading && ready ? "Checking" : "" }}</span>
    <span v-if="error" :id="wiring.errorId" class="j3-text-field-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
