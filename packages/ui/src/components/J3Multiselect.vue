<script setup lang="ts" generic="T extends J3SelectValue = J3SelectValue">
import { computed, nextTick, provide, toRaw, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import type { J3MultiselectEvents, J3MultiselectProps, J3MultiselectSlots } from "../metadata/multiselect";
import { selectDefaults, type J3SelectValue } from "../metadata/select";
import { useChooser } from "../primitives/chooser";
import ChooserPanel from "../primitives/ChooserPanel.vue";
import { useFieldsetDisabled } from "../primitives/field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { popupOwnScrollKey } from "../primitives/popup";
import { numberText } from "../primitives/money";
import J3Chip from "./J3Chip.vue";
import J3Icon from "./J3Icon.vue";
import J3Popover from "./J3Popover.vue";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3MultiselectProps<T>>(), selectDefaults);
const emit = defineEmits<J3MultiselectEvents<T>>();
defineSlots<J3MultiselectSlots>();
const wiring = useFieldControl(props, "J3Multiselect");
const attrs = useControlAttrs();
const fieldset = useFieldsetDisabled();
const disabled = computed(() => wiring.value.disabled || fieldset.value);
const selectable = useSelectable("chrome", () => props.selectable);
const model = computed(() => props.modelValue ?? []);
const selected = computed(() => new Set<J3SelectValue>(model.value.map(value => toRaw(value))));
provide(popupOwnScrollKey, true);
const chooser = useChooser(props, () => disabled.value, value => selected.value.has(value), value => emit("update:open", value));
const { open, setOpen, options, chosen, rowKey, triggerKey, leave } = chooser;
const choices = computed(() => options.value.filter(row => !row.divider && chosen(row)));
const summary = computed(() => {
  const n = choices.value.length;
  return n ? `· ${numberText(n)} selected item${n === 1 ? "" : "s"}` : props.placeholder || "Choose";
});
const listId = computed(() => wiring.value.id + "-options");
const labelId = computed(() => wiring.value.labelId ?? (attrs.control.value["aria-labelledby"] as string | undefined));
const trigger = useTemplateRef<HTMLButtonElement>("trigger");
type Row = typeof options.value[number];

function without(row: Row) {
  return model.value.filter(value => toRaw(value) !== toRaw(row.value));
}
function pick(row: Row) {
  if (disabled.value || row.disabled || row.divider) return;
  emit("update:modelValue", chosen(row) ? without(row) : [...model.value, row.value as T]);
  emit("select", row.item);
}
function remove(row: Row) {
  if (disabled.value) return;
  emit("update:modelValue", without(row));
  void nextTick(() => trigger.value?.focus({ preventScroll: true }));
}
function clear() {
  if (disabled.value || !model.value.length) return;
  emit("update:modelValue", []);
  chooser.filter.value?.focus({ preventScroll: true });
}
</script>

<template>
  <div v-bind="{ ...attrs.root.value, ...(label && !wiring.inField ? { 'data-j3-labelled': '' } : {}) }" class="j3-select j3-multiselect" @keydown="triggerKey" @focusout="leave"
    data-j3-cmp="J3Multiselect" :data-j3-selectable="String(selectable)">
    <span v-if="label && !wiring.inField" class="j3-select-label">{{ label }}</span>
    <J3Popover
      class="j3-select-popup" :open="open" :disabled="disabled" :label="label || 'Options'" :selectable="selectable"
      @update:open="setOpen"
    >
      <template #trigger="{ toggle }">
        <slot name="trigger" :open="open" :toggle="toggle">
          <!-- A stable, full-frame button anchors the popover even when the last chip is removed.
               Chip actions are siblings so no interactive element is nested in a button. -->
          <div class="j3-multiselect-frame" :class="{ 'j3-multiselect-filled': choices.length }">
            <button
              ref="trigger" v-bind="attrs.control.value" :id="wiring.id" type="button" :disabled="disabled"
              :class="['j3-select-trigger', 'j3-multiselect-trigger', { 'j3-select-trigger--ghost': !choices.length && variant === 'ghost' }]"
              :aria-label="(($attrs['aria-label'] as string) || label || 'Select') + ' ' + summary"
              :aria-labelledby="labelId && labelId + ' ' + wiring.id + '-value'"
              :aria-describedby="wiring.describedBy" :aria-invalid="wiring.invalid || undefined"
              aria-haspopup="listbox" :aria-expanded="open" :aria-controls="open ? listId : undefined"
              @click="toggle"
            >
              <span class="j3-select-content">
                <J3Icon v-if="!choices.length && icon" class="j3-select-icon" :name="icon" :size="14" />
                <span :id="wiring.id + '-value'" :hidden="!!choices.length" class="j3-select-value j3-select-placeholder">{{ summary }}</span>
                <span class="j3-select-end" aria-hidden="true">
                  <span class="j3-multiselect-chevron">
                    <svg width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M.75 .75 4 4.25 7.25 .75" />
                    </svg>
                  </span>
                </span>
              </span>
            </button>
            <div v-if="choices.length" class="j3-multiselect-chips">
              <J3Chip v-for="(row, i) in choices" :key="rowKey(row, i)" :label="row.text"
                removable :disabled="disabled" :selectable="selectable" @remove="remove(row)" />
            </div>
          </div>
        </slot>
      </template>
      <ChooserPanel
        :chooser="chooser" :wiring="wiring" :list-id="listId" :label="label" :label-id="labelId"
        :selectable="selectable" :pick="pick" multiple :can-clear="!!model.length" :clear="clear"
      >
        <template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
      </ChooserPanel>
    </J3Popover>
    <span v-if="error" :id="wiring.errorId" class="j3-select-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
