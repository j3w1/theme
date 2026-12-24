<script setup lang="ts" generic="T extends J3SelectValue = J3SelectValue">
import { computed, provide, toRaw } from "vue";
import { useSelectable } from "../config";
import { selectDefaults, type J3SelectEvents, type J3SelectProps, type J3SelectSlots, type J3SelectValue } from "../metadata/select";
import { useChooser } from "../primitives/chooser";
import { useFieldsetDisabled } from "../primitives/field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { popupOwnScrollKey } from "../primitives/popup";
import ChooserPanel from "../primitives/ChooserPanel.vue";
import J3Icon from "./J3Icon.vue";
import J3Popover from "./J3Popover.vue";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3SelectProps<T>>(), selectDefaults);
const emit = defineEmits<J3SelectEvents<T>>();
defineSlots<J3SelectSlots>();
const wiring = useFieldControl(props, "J3Select");
const attrs = useControlAttrs();
const fieldset = useFieldsetDisabled();
const disabled = computed(() => wiring.value.disabled || fieldset.value);
const selectable = useSelectable("chrome", () => props.selectable);
provide(popupOwnScrollKey, true);
const chooser = useChooser(props, () => disabled.value, value => value === toRaw(props.modelValue), value => emit("update:open", value));
const { open, setOpen, options, rows, chosen, triggerKey, leave } = chooser;
const choice = computed(() => options.value.find(chosen));
const text = computed(() => choice.value?.text ?? (props.placeholder || "Choose"));
const listId = computed(() => wiring.value.id + "-options");
const labelId = computed(() => wiring.value.labelId ?? (attrs.control.value["aria-labelledby"] as string | undefined));

function pick(row: typeof rows.value[number], close: () => void) {
  if (disabled.value || row.disabled || row.divider) return;
  emit("update:modelValue", row.value as T);
  emit("select", row.item);
  close();
}
</script>

<template>
  <div v-bind="{ ...attrs.root.value, ...(label && !wiring.inField ? { 'data-j3-labelled': '' } : {}) }" class="j3-select" @keydown="triggerKey" @focusout="leave" data-j3-cmp="J3Select" :data-j3-selectable="String(selectable)">
    <span v-if="label && !wiring.inField" class="j3-select-label">{{ label }}</span>
    <J3Popover
      class="j3-select-popup" :open="open" :disabled="disabled" :label="label || 'Options'" :selectable="selectable"
      @update:open="setOpen"
    >
      <template #trigger="{ toggle }">
        <slot name="trigger" :open="open" :toggle="toggle">
          <button
            v-bind="attrs.control.value" :id="wiring.id" type="button" :disabled="disabled"
            :class="['j3-select-trigger', { 'j3-select-trigger--ghost': variant === 'ghost' }]"
            :aria-label="($attrs['aria-label'] as string) || (label || 'Select') + ' ' + text"
            :aria-labelledby="labelId && labelId + ' ' + wiring.id + '-value'"
            :aria-describedby="wiring.describedBy" :aria-invalid="wiring.invalid || undefined"
            aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open ? listId : undefined"
            @click="toggle"
          >
            <span class="j3-select-content">
              <J3Icon v-if="icon" class="j3-select-icon" :name="icon" :size="14" />
              <span :id="wiring.id + '-value'" :class="['j3-select-value', { 'j3-select-placeholder': !choice }]">{{ text }}</span>
              <span class="j3-select-end" aria-hidden="true">
                <svg width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M.75 .75 4 4.25 7.25 .75" />
                </svg>
              </span>
            </span>
          </button>
        </slot>
      </template>
      <template #default="{ close }">
        <ChooserPanel
          :chooser="chooser" :wiring="wiring" :list-id="listId" :label="label" :label-id="labelId"
          :selectable="selectable" :pick="row => pick(row, close)"
        >
          <template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
        </ChooserPanel>
      </template>
    </J3Popover>
    <span v-if="error" :id="wiring.errorId" class="j3-select-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
