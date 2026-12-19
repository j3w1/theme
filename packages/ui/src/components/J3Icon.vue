<script lang="ts">
import mark from "../icons/j3w1-mark.svg?raw";

// Preserve the pinned SVG bytes without depending on a public asset URL.
const markUrl = "data:image/svg+xml," + encodeURIComponent(mark);
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { useIcon } from "../primitives/interaction";
import { iconDefaults, type J3IconProps } from "../metadata/icon";
import paths from "../icons/paths.json";

export type { J3IconProps } from "../metadata/icon";

const props = withDefaults(defineProps<J3IconProps>(), iconDefaults);
const selectable = useSelectable("chrome", () => props.selectable);
const custom = useIcon(() => props.name);
const path = computed(() => Object.hasOwn(paths, props.name) ? paths[props.name as keyof typeof paths] : undefined);
const size = computed(() => props.size && props.size > 0 && Number.isFinite(props.size) ? props.size + "px" : undefined);
</script>

<template>
  <span
    v-if="name === 'j3w1' || custom || path"
    :class="['j3-icon', { 'j3-icon-brand': brand, 'j3-icon--mark': name === 'j3w1' }]"
    data-j3-cmp="J3Icon"
    :data-j3-selectable="String(selectable)"
    :style="{ width: name === 'j3w1' ? undefined : size, height: size }"
    aria-hidden="true"
  >
    <img v-if="name === 'j3w1'" :src="markUrl" alt="" />
    <component v-else-if="custom" :is="custom" />
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="j3-icon-glyph"
      stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <path :d="path" />
    </svg>
  </span>
</template>
