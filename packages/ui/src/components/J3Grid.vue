<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { gridDefaults, layoutLength, layoutStyle, type J3GridProps } from "../metadata/layout";

export type { J3GridProps } from "../metadata/layout";

const props = withDefaults(defineProps<J3GridProps>(), { ...gridDefaults, selectable: undefined });
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const count = (value: number) => Number.isInteger(value) && value > 0 ? value : gridDefaults.columns;
const columns = computed(() => {
  const min = layoutLength(props.min);
  if (min) return `repeat(auto-fit, minmax(min(100%, ${min}), 1fr))`;
  if (typeof props.columns === "string" && props.columns.trim()) return props.columns;
  return `repeat(${count(typeof props.columns === "number" ? props.columns : gridDefaults.columns)}, minmax(0, 1fr))`;
});
const style = computed(() => ({ ...layoutStyle(props), gridTemplateColumns: columns.value }));
</script>

<template>
  <div class="j3-grid" data-j3-cmp="J3Grid" :data-j3-selectable="String(selectable)" :style="style">
    <slot />
  </div>
</template>
