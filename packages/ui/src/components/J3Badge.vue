<script setup lang="ts">
import { Comment, computed, useSlots } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  badgeDefaults,
  resolveBadgeTone,
  slotText,
  type J3BadgeEvents,
  type J3BadgeProps,
  type J3BadgeSlots,
} from "../metadata/labels";
import { textOf } from "../metadata/text";
import J3Button from "./J3Button.vue";

export type { J3BadgeEvents, J3BadgeProps, J3BadgeSlots, J3BadgeTone, J3BadgeVariant } from "../metadata/labels";

const props = withDefaults(defineProps<J3BadgeProps>(), badgeDefaults);
const emit = defineEmits<J3BadgeEvents>();
defineSlots<J3BadgeSlots>();
const slots = useSlots();

const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const tone = computed(() => resolveBadgeTone(props.tone));
const interactive = computed(() => props.pressed !== undefined);
const text = computed(() => (props.label === undefined ? "" : textOf(props.label, config.value.locale)));
const removeLabel = computed(() => {
  const targetName = slotText(slots.default?.(), Comment) || text.value.trim();
  return targetName ? `Remove ${targetName}` : "Remove";
});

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
  ><slot>{{ text }}</slot><J3Button
      v-if="removable && !interactive"
      class="j3-badge-remove"
      variant="tertiary"
      icon="close"
      :aria-label="removeLabel"
      :disabled="disabled"
      @click.stop="onRemove"
    /></component>
</template>
