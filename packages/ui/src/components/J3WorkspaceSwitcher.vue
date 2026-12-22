<script setup lang="ts" generic="T extends J3WorkspaceSwitcherValue = J3WorkspaceSwitcherValue">
import {
  workspaceSwitcherDefaults,
  type J3WorkspaceSwitcherEvents,
  type J3WorkspaceSwitcherProps,
  type J3WorkspaceSwitcherSlots,
  type J3WorkspaceSwitcherValue,
} from "../metadata/workspace-switcher";
import J3Select from "./J3Select.vue";

// J3Select is the root, so attributes go where it puts them: class and style there, its own props and events to it, the rest on the trigger.
defineOptions({ name: "J3WorkspaceSwitcher" });
const props = withDefaults(defineProps<J3WorkspaceSwitcherProps<T>>(), workspaceSwitcherDefaults);
const emit = defineEmits<J3WorkspaceSwitcherEvents<T>>();
defineSlots<J3WorkspaceSwitcherSlots>();
</script>

<template>
  <J3Select
    class="j3-workspace-switcher" :label="props.label || 'Workspace'" :options="props.items" :model-value="props.modelValue"
    :disabled="props.disabled" :selectable="props.selectable"
    @update:model-value="emit('update:modelValue', $event)" @select="emit('select', $event)"
  >
    <template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
  </J3Select>
</template>
