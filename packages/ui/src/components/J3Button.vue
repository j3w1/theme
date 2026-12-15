<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, type J3Selectable } from "../config";

export type J3ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

export interface J3ButtonProps {
  variant?: J3ButtonVariant;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  selectable?: J3Selectable;
}

const props = withDefaults(defineProps<J3ButtonProps>(), {
  variant: "secondary",
  type: "button",
  disabled: false,
  selectable: undefined,
});

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

const config = useJ3Config();
const effectiveSelectable = computed<J3Selectable>(() => props.selectable ?? config.value.selectable);

function onClick(event: MouseEvent): void {
  if (props.disabled) return;
  emit("click", event);
}
</script>

<template>
  <button
    :type="props.type"
    :disabled="props.disabled"
    :class="['j3-button', `j3-button--${props.variant}`]"
    :data-j3-selectable="String(effectiveSelectable)"
    @click="onClick"
  >
    <slot />
  </button>
</template>
