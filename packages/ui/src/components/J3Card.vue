<script setup lang="ts">
import { useSelectable } from "../config";
import { cardDefaults, type J3CardProps, type J3SurfaceSlots } from "../metadata/surface";

export type { J3CardProps } from "../metadata/surface";

const props = withDefaults(defineProps<J3CardProps>(), cardDefaults);
defineSlots<J3SurfaceSlots>();
const selectable = useSelectable("content", () => props.selectable);
</script>

<template>
  <component
    :is="href ? 'a' : 'section'"
    :class="['j3-card', { 'j3-card--compact': compact, 'j3-card--link': href }]"
    data-j3-cmp="J3Card"
    :data-j3-selectable="String(selectable)"
    :href="href || undefined"
    :aria-busy="loading ? 'true' : undefined"
  >
    <slot name="header" />
    <slot />
    <footer v-if="$slots.footer" class="j3-card-footer"><slot name="footer" /></footer>
  </component>
</template>
