<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  badgeDefaults,
  CHIP_REMOVE_PATH,
  resolveBadgeTone,
  type J3BadgeEvents,
  type J3BadgeProps,
  type J3BadgeSlots,
} from "../metadata/labels";
import { textOf } from "../metadata/text";

export type { J3BadgeEvents, J3BadgeProps, J3BadgeSlots, J3BadgeTone, J3BadgeVariant } from "../metadata/labels";

const props = withDefaults(defineProps<J3BadgeProps>(), badgeDefaults);
const emit = defineEmits<J3BadgeEvents>();
defineSlots<J3BadgeSlots>();

const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const tone = computed(() => resolveBadgeTone(props.tone));
const interactive = computed(() => props.pressed !== undefined);
const text = computed(() => (props.label === undefined ? "" : textOf(props.label, config.value.locale)));
const removeLabel = computed(() => `Remove ${text.value}`);

function onClick(event: MouseEvent): void {
  if (props.disabled) return;
  emit("click", event);
}

function onRemove(event: MouseEvent): void {
  event.stopPropagation();
  if (props.disabled) return;
  emit("remove");
}
</script>

<template>
  <component
    :is="interactive ? 'button' : 'span'"
    :type="interactive ? 'button' : undefined"
    :aria-pressed="interactive ? String(pressed) : undefined"
    :disabled="interactive ? disabled : undefined"
    :aria-disabled="!interactive && disabled ? 'true' : undefined"
    :class="['j3-badge', `j3-badge--${tone}`, variant && `j3-badge--${variant}`, { 'j3-badge--removable': removable && !interactive }]"
    data-j3-cmp="J3Badge"
    :data-j3-selectable="String(selectable)"
    @click="onClick"
  ><slot>{{ text }}</slot><button
      v-if="removable && !interactive"
      type="button"
      class="j3-badge-remove"
      :aria-label="removeLabel"
      :disabled="disabled"
      @click="onRemove"
    ><svg width="7" height="7" viewBox="0 0 7 7" fill="none" stroke="currentColor" aria-hidden="true" focusable="false"><path :d="CHIP_REMOVE_PATH" /></svg></button></component>
</template>
