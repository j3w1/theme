<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { cardDefaults, type J3CardProps, type J3SurfaceSlots } from "../metadata/surface";
import { safeUrl } from "../primitives/url";
import J3PageHeader from "./J3PageHeader.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type { J3CardProps } from "../metadata/surface";

const props = withDefaults(defineProps<J3CardProps>(), cardDefaults);
const slots = defineSlots<J3SurfaceSlots>();
const selectable = useSelectable("content", () => props.selectable);
// The kit's link rule: a refused address draws the plain section.
const link = computed(() => safeUrl(props.href));
</script>

<template>
  <component
    :is="link ? 'a' : 'section'"
    :class="['j3-card', { 'j3-card--compact': compact, 'j3-card--link': link }]"
    data-j3-cmp="J3Card"
    :data-j3-selectable="String(selectable)"
    :href="link || undefined"
    :aria-busy="loading ? 'true' : undefined"
  >
    <slot name="header">
      <J3PageHeader v-if="title || slots.actions" :title="title" :description="description" :count="count" :level="2">
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </J3PageHeader>
    </slot>
    <!-- v1.38's loading state renders J3Skeleton (three lines, role=status, aria-label=Loading) while aria-busy stays on the card. -->
    <J3Skeleton v-if="loading" :lines="3" />
    <slot v-else />
    <footer v-if="slots.footer" class="j3-card-footer"><slot name="footer" /></footer>
  </component>
</template>
