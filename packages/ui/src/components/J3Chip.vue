<script setup lang="ts">
import { Comment, computed, useSlots } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  CHIP_REMOVE_PATH,
  chipDefaults,
  resolveChipTone,
  slotText,
  type J3ChipEvents,
  type J3ChipProps,
  type J3ChipSlots,
} from "../metadata/labels";
import { textOf } from "../metadata/text";

export type { J3ChipEvents, J3ChipProps, J3ChipSlots, J3ChipTone, J3ChipVariant } from "../metadata/labels";

const props = withDefaults(defineProps<J3ChipProps>(), chipDefaults);
const emit = defineEmits<J3ChipEvents>();
defineSlots<J3ChipSlots>();
const slots = useSlots();

const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const isUnit = computed(() => props.variant === "unit");
const tone = computed(() => resolveChipTone(props.tone));
const interactive = computed(() => !isUnit.value && props.pressed !== undefined);
const showRemove = computed(() => !isUnit.value && props.removable && !interactive.value);
const text = computed(() => (props.label === undefined ? "" : textOf(props.label, config.value.locale)));
const removeLabel = computed(() => {
  const targetName = slotText(slots.default?.(), Comment) || text.value.trim();
  return targetName ? `Remove ${targetName}` : "Remove";
});

function onClick(event: MouseEvent): void {
  if (props.disabled || isUnit.value) return;
  emit("click", event);
}

function onRemove(event: MouseEvent): void {
  event.stopPropagation();
  if (props.disabled) return;
  emit("remove");
}
</script>

<template>
  <span
    v-if="isUnit"
    class="j3-chip j3-chip--unit"
    data-j3-cmp="J3Chip"
    :data-j3-selectable="String(selectable)"
  ><slot>{{ text }}</slot></span>
  <component
    :is="interactive ? 'button' : 'span'"
    v-else
    :type="interactive ? 'button' : undefined"
    :aria-pressed="interactive ? String(pressed) : undefined"
    :disabled="interactive ? disabled : undefined"
    :aria-disabled="!interactive && disabled ? 'true' : undefined"
    :class="['j3-chip', `j3-chip--${tone}`, variant && `j3-chip--${variant}`, { 'j3-chip--removable': showRemove }]"
    data-j3-cmp="J3Chip"
    :data-j3-selectable="String(selectable)"
    @click="onClick"
  ><slot>{{ text }}</slot><button
      v-if="showRemove"
      type="button"
      class="j3-chip-remove"
      :aria-label="removeLabel"
      :disabled="disabled"
      @click="onRemove"
    ><svg width="7" height="7" viewBox="0 0 7 7" fill="none" stroke="currentColor" aria-hidden="true" focusable="false"><path :d="CHIP_REMOVE_PATH" /></svg></button></component>
</template>
