<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  filterBarDefaults,
  type J3FilterBarEvents,
  type J3FilterBarProps,
  type J3FilterBarSlots,
} from "../metadata/tables";
import { optionValue } from "../primitives/options";
import J3Button from "./J3Button.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Tabs from "./J3Tabs.vue";

defineOptions({ name: "J3FilterBar" });

export type {
  J3FilterBarEvents,
  J3FilterBarProps,
  J3FilterBarSlots,
} from "../metadata/tables";

const props = withDefaults(defineProps<J3FilterBarProps>(), filterBarDefaults);
const emit = defineEmits<J3FilterBarEvents>();
defineSlots<J3FilterBarSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const filterItems = computed(() => props.filters ?? []);
const searchLabel = computed(() => props.label || "Search");

function onClear(): void {
  emit("update:modelValue", "");
  emit("update:active", filterItems.value.length ? optionValue(filterItems.value[0]!) : undefined);
  emit("clear");
}
</script>

<template>
  <div
    class="j3-filter-bar"
    data-j3-cmp="J3FilterBar"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <J3SearchField
      :model-value="modelValue ?? ''"
      :label="searchLabel"
      :placeholder="searchLabel"
      :count="count"
      :selectable="resolvedSelectable"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <J3Tabs
      v-if="filterItems.length"
      :model-value="active"
      :items="filterItems"
      label="Quick filters"
      :selectable="resolvedSelectable"
      @update:model-value="emit('update:active', $event)"
    />
    <slot />
    <slot name="actions" />
    <J3Button
      variant="tertiary"
      class="j3-filter-bar-clear"
      :selectable="resolvedSelectable"
      @click="onClear"
    >Clear</J3Button>
  </div>
</template>
