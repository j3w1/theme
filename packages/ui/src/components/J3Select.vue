<script setup lang="ts" generic="T extends J3SelectValue = J3SelectValue">
import { computed, toRaw } from "vue";
import { useSelectable } from "../config";
import { selectDefaults, type J3SelectEvents, type J3SelectProps, type J3SelectSlots, type J3SelectValue } from "../metadata/select";
import { useChooser } from "../primitives/chooser";
import { useFieldsetDisabled } from "../primitives/field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { numberText } from "../primitives/money";
import J3Icon from "./J3Icon.vue";
import J3Kbd from "./J3Kbd.vue";
import J3Match from "./J3Match.vue";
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
const { open, setOpen, searchable, query, filter, options, rows, current, chosen, highlight, triggerKey, optionKey, filterKey, leave } =
  useChooser(props, () => disabled.value, value => value === toRaw(props.modelValue), value => emit("update:open", value));
const choice = computed(() => options.value.find(chosen));
const hasOptions = computed(() => rows.value.some(row => !row.divider));
const text = computed(() => choice.value?.text ?? (props.placeholder || "Choose"));
const listId = computed(() => wiring.value.id + "-options");
const labelId = computed(() => wiring.value.labelId ?? (attrs.control.value["aria-labelledby"] as string | undefined));

// Object-valued options keep one DOM row per value object, so an insertion or removal before a
// focused option never hands that option's button to another value.
const objectKeys = new WeakMap<object, number>();
let nextObjectKey = 0;
function rowKey(row: typeof rows.value[number], index: number) {
  if (row.divider) return index;
  if (typeof row.value !== "object" || row.value === null) return typeof row.value + row.value;
  const value = toRaw(row.value) as object;
  let key = objectKeys.get(value);
  if (key === undefined) objectKeys.set(value, key = ++nextObjectKey);
  return "object" + key;
}

function pick(row: typeof rows.value[number], close: () => void) {
  if (disabled.value || row.disabled || row.divider) return;
  emit("update:modelValue", row.value as T);
  emit("select", row.item);
  close();
}
</script>

<template>
  <div v-bind="attrs.root.value" class="j3-select" @keydown="triggerKey" @focusout="leave" data-j3-cmp="J3Select" :data-j3-selectable="String(selectable)">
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
        <div v-if="searchable" class="j3-select-search">
          <div class="j3-select-filter">
            <J3Icon name="search" :size="18" />
            <input
              ref="filter" v-model="query" type="text" aria-label="Filter options" :aria-controls="listId"
              autocomplete="off" @keydown="filterKey($event, row => pick(row, close))"
            />
            <span role="status">{{ rows.length }}</span>
            <button v-if="query" type="button" aria-label="Clear filter" @click="query = ''; filter?.focus()">
              <J3Icon name="close" :size="18" />
            </button>
          </div>
        </div>
        <div
          v-if="hasOptions" :id="listId" ref="list" role="listbox" :aria-label="label || 'Options'" :aria-labelledby="labelId"
          :aria-required="wiring.required || undefined" :aria-invalid="wiring.invalid || undefined"
        >
          <template v-for="(row, index) in rows" :key="rowKey(row, index)">
            <div v-if="row.divider" role="separator" class="j3-select-divider"></div>
            <button
              v-else type="button" role="option" class="j3-select-option" :disabled="row.disabled"
              :aria-selected="chosen(row)" :aria-label="searchable ? row.text : undefined"
              :tabindex="row === current ? 0 : -1" @click="pick(row, close)" @keydown="optionKey($event, row)"
            >
              <span class="j3-select-tick" aria-hidden="true">
                <J3Icon v-if="chosen(row) || (typeof row.item === 'object' && row.item.checked)" name="check" :size="14" />
                <J3Icon v-else-if="typeof row.item === 'object' && row.item.icon" :name="row.item.icon" :size="14" />
              </span>
              <slot name="option" :option="row.item" :selected="chosen(row)" :query="query" :highlight="highlight">
                <J3Match class="j3-select-text" :text="row.text" :query="query" :selectable="selectable" />
              </slot>
              <small v-if="row.count != null">{{ numberText(row.count) }}</small>
              <span v-if="row.keys" class="j3-select-keys"><J3Kbd v-for="key in row.keys" :key="key">{{ key }}</J3Kbd></span>
            </button>
          </template>
        </div>
        <span v-else :id="listId" role="status">No matches</span>
      </template>
    </J3Popover>
    <span v-if="error" :id="wiring.errorId" class="j3-select-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
