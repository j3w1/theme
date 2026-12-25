<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { layoutStyle, type J3StackProps } from "../metadata/layout";

export type { J3StackProps } from "../metadata/layout";

const props = withDefaults(defineProps<J3StackProps>(), { selectable: undefined });
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const style = computed(() => layoutStyle(props));
</script>

<template>
  <div class="j3-stack" data-j3-cmp="J3Stack" :data-j3-selectable="String(selectable)" :style="style">
    <slot />
  </div>
</template>
