<script setup lang="ts">
import { computed } from "vue";
import { useJ3Config, type J3Selectable } from "../config";
import { buttonDefaults, type J3ButtonEvents, type J3ButtonProps, type J3ButtonSlots } from "../metadata/button";

export type { J3ButtonProps, J3ButtonVariant } from "../metadata/button";

const props = withDefaults(defineProps<J3ButtonProps>(), buttonDefaults);
const emit = defineEmits<J3ButtonEvents>();
defineSlots<J3ButtonSlots>();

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
