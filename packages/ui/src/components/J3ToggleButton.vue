<script setup lang="ts">
import J3Button from "./J3Button.vue";
import { useSelectable } from "../config";
import { toggleDefaults, type J3ToggleButtonProps, type J3ToggleButtonEvents } from "../metadata/toggle-button";

export type { J3ToggleButtonProps } from "../metadata/toggle-button";

const props = withDefaults(defineProps<J3ToggleButtonProps>(), toggleDefaults);
const emit = defineEmits<J3ToggleButtonEvents>();
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("chrome", () => props.selectable);

// v1.38 actions.js delegates disabled and busy suppression to J3Button.
function toggle(event: MouseEvent) {
  emit("update:modelValue", !props.modelValue);
  emit("click", event);
}
</script>

<template>
  <J3Button
    class="j3-toggle-button" data-j3-cmp="J3ToggleButton"
    :variant="variant" :disabled="disabled" :loading="loading" :icon="icon"
    :selectable="selectable" :aria-pressed="modelValue" @click="toggle"
  >
    <template v-if="$slots.default || label != null" #default><slot>{{ label }}</slot></template>
  </J3Button>
</template>
