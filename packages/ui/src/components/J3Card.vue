<script setup lang="ts">
import { useSelectable } from "../config";
import { cardDefaults, type J3CardProps, type J3SurfaceSlots } from "../metadata/surface";
import J3PageHeader from "./J3PageHeader.vue";

export type { J3CardProps } from "../metadata/surface";

const props = withDefaults(defineProps<J3CardProps>(), cardDefaults);
const slots = defineSlots<J3SurfaceSlots>();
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
    <slot name="header">
      <J3PageHeader v-if="title || slots.actions" :title="title" :description="description" :level="2">
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </J3PageHeader>
    </slot>
    <!-- v1.38's loading skeleton (J3Skeleton): three lines in place of the content, a status named Loading so the state is
         announced; the lines themselves are decorative, and aria-busy stays on the card. -->
    <div v-if="loading" class="j3-card-skeleton" role="status" aria-label="Loading"><span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" /></div>
    <slot v-else />
    <footer v-if="slots.footer" class="j3-card-footer"><slot name="footer" /></footer>
  </component>
</template>
