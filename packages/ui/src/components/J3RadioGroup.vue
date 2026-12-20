<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, useId, warn } from "vue";
import { useSelectable } from "../config";
import { radioGroupDefaults, type J3RadioGroupEvents, type J3RadioGroupProps, type J3RadioGroupSlots } from "../metadata/radio-group";
import { useField } from "../primitives/field";
import { optionDisabled, optionText, optionValue, rovingStop, rovingTarget, type J3ChoiceItem } from "../primitives/options";

export type { J3RadioGroupOrientation, J3RadioGroupProps } from "../metadata/radio-group";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3RadioGroupProps>(), radioGroupDefaults);
const emit = defineEmits<J3RadioGroupEvents>();
defineSlots<J3RadioGroupSlots>();
const selectable = useSelectable("chrome", () => props.selectable);
// Inside a J3Field the group takes the field's id, describing line, invalid, required and disabled state and the field's
// label names it; alone, its legend names it. Its own error marks it invalid and describes it either way (#211: one
// control per J3Field). This is field-control.ts's wiring from #222, read from useField directly until #222 lands on v5,
// when the group moves to useFieldControl. The ids come from useId, so they hydrate unchanged.
const field = useField();
const allAttrs = useAttrs();
const own = useId();
onMounted(() => {
  if (!field && !props.legend && !props.label && !allAttrs["aria-label"] && !allAttrs["aria-labelledby"]) {
    warn("J3RadioGroup: give it a legend or label, an aria-label or aria-labelledby, or put it in a J3Field, so it has an accessible name.");
  }
});
const wiring = computed(() => {
  const scope = field?.value;
  const id = scope?.id ?? (typeof allAttrs.id === "string" && allAttrs.id ? allAttrs.id : own);
  const errorId = `${id}-error`;
  return {
    inField: Boolean(scope),
    id,
    labelId: scope?.labelId,
    errorId,
    describedBy: [scope?.describedBy, props.error ? errorId : undefined, allAttrs["aria-describedby"]].filter(Boolean).join(" ") || undefined,
    invalid: Boolean(props.error) || Boolean(scope?.invalid),
    required: props.required || Boolean(scope?.required),
    disabled: props.disabled || Boolean(scope?.disabled),
  };
});
// The root keeps class and style; every other attribute goes to the radiogroup.
const attrs = {
  root: computed(() => ({ class: allAttrs.class, style: allAttrs.style })),
  control: computed(() => {
    const { class: _class, style: _style, id: _id, "aria-describedby": _described, ...rest } = allAttrs;
    void _class; void _style; void _id; void _described;
    return rest;
  }),
};
const title = computed(() => (wiring.value.inField ? "" : props.legend || props.label || ""));
const legendId = computed(() => `${wiring.value.id}-legend`);
const hintId = computed(() => `${wiring.value.id}-hint`);
const describedBy = computed(() => [wiring.value.describedBy, !props.error && props.hint ? hintId.value : undefined].filter(Boolean).join(" ") || undefined);
const labelledBy = computed(() => wiring.value.labelId ?? (title.value ? legendId.value : undefined));

const items = computed(() => props.options ?? props.items ?? []);
const enabled = computed(() => (wiring.value.disabled ? [] : items.value.filter(item => !optionDisabled(item))));
const stop = computed(() => rovingStop(enabled.value, props.modelValue));
const rows = ref<HTMLButtonElement[]>([]);
const isOff = (item: J3ChoiceItem) => wiring.value.disabled || optionDisabled(item);
const tabindexOf = (item: J3ChoiceItem) => (enabled.value.indexOf(item) === stop.value ? 0 : -1);

function choose(item: J3ChoiceItem): void {
  if (isOff(item)) return;
  emit("update:modelValue", optionValue(item));
  emit("select", item);
}

// v1.38's keys: the arrows choose the next or previous enabled option and move focus to it, wrapping; Home and End the
// first and last. Disabled options are skipped. Tab leaves the group, which is one tab stop.
function onKeydown(event: KeyboardEvent, item: J3ChoiceItem): void {
  const target = rovingTarget(event.key, enabled.value.indexOf(item), enabled.value.length);
  if (target === null) return;
  event.preventDefault();
  event.stopPropagation();
  const next = enabled.value[target];
  choose(next);
  rows.value[items.value.indexOf(next)]?.focus();
}
</script>

<template>
  <component
    :is="wiring.inField ? 'div' : 'fieldset'"
    :class="['j3-radio-group', { 'j3-radio-group--row': orientation === 'horizontal', 'j3-radio-group--invalid': wiring.invalid }]"
    data-j3-cmp="J3RadioGroup"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <legend v-if="title" :id="legendId" class="j3-radio-group-legend">{{ title }}</legend>
    <div
      v-bind="attrs.control.value"
      :id="wiring.id"
      class="j3-radio-group-list"
      role="radiogroup"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      :aria-invalid="wiring.invalid ? 'true' : undefined"
      :aria-required="wiring.required ? 'true' : undefined"
    >
      <button
        v-for="(item, index) in items"
        :key="optionValue(item)"
        :ref="element => { if (element) rows[index] = element as HTMLButtonElement; }"
        type="button"
        class="j3-radio"
        role="radio"
        :aria-checked="optionValue(item) === modelValue ? 'true' : 'false'"
        :disabled="isOff(item)"
        :tabindex="tabindexOf(item)"
        @click="choose(item)"
        @keydown="onKeydown($event, item)"
      >
        <i class="j3-radio-mark" aria-hidden="true"></i>
        <slot name="item" :item="item" :active="optionValue(item) === modelValue">{{ optionText(item) }}</slot>
      </button>
    </div>
    <span v-if="error" :id="wiring.errorId" class="j3-radio-group-help" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
    <span v-else-if="hint" :id="hintId" class="j3-radio-group-help">{{ hint }}</span>
  </component>
</template>
