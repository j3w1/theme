<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  loadingIndicatorDefaults,
  type J3LoadingIndicatorProps,
} from "../metadata/progress";

export type { J3LoadingIndicatorProps, J3LoadingIndicatorSize } from "../metadata/progress";

const props = withDefaults(defineProps<J3LoadingIndicatorProps>(), loadingIndicatorDefaults);
const selectable = useSelectable("content", () => props.selectable);
const sizeClass = computed(() => (props.size === "sm" || props.size === "lg" ? `j3-loading-indicator--${props.size}` : undefined));
</script>

<template>
  <span
    :class="['j3-loading-indicator', sizeClass]"
    role="status"
    data-j3-cmp="J3LoadingIndicator"
    :data-j3-selectable="String(selectable)"
  >
    <i class="j3-loading-indicator-ring" aria-hidden="true" />
    <template v-if="label">{{ label }}</template>
  </span>
</template>
