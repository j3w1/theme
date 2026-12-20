<script setup lang="ts">
import { computed, getCurrentInstance, useId, watchEffect } from "vue";
import mark from "../icons/j3w1-mark.svg?raw";
import { useSelectable } from "../config";
import { useIcon } from "../primitives/interaction";
import { iconDefaults, type J3IconProps } from "../metadata/icon";
import { getAppBrandRenderer, isKnownBrandName, warnUnregisteredBrand } from "../icons/brand-registry";
import paths from "../icons/paths.json";

export type { J3IconProps } from "../metadata/icon";

const props = withDefaults(defineProps<J3IconProps>(), iconDefaults);
const appContext = getCurrentInstance()?.appContext;
const selectable = useSelectable("chrome", () => props.selectable);
const custom = useIcon(() => props.name);
const uid = useId();
const path = computed(() => Object.hasOwn(paths, props.name) ? paths[props.name as keyof typeof paths] : undefined);
const numericSize = computed(() => (props.size && props.size > 0 && Number.isFinite(props.size) ? props.size : 14));
const size = computed(() => props.size && props.size > 0 && Number.isFinite(props.size) ? props.size + "px" : undefined);
// Preserve the pinned SVG bytes without depending on a public asset URL.
const markUrl = computed(() => "data:image/svg+xml," + encodeURIComponent(mark));
const brandNode = computed(() => {
  if (props.name === "j3w1" || custom.value || path.value) return null;
  const renderer = getAppBrandRenderer(appContext);
  const safeKey = props.name.toLowerCase().replace(/[^a-z0-9-]/g, "_") || "m";
  return renderer ? renderer(props.name, numericSize.value, Boolean(props.brand), `j3-icon-${safeKey}-${uid}-`) : null;
});
const fallbackGrid = computed(() => {
  if (props.name === "j3w1" || custom.value || path.value || brandNode.value) return false;
  return isKnownBrandName(props.name);
});
watchEffect(() => {
  if (fallbackGrid.value) warnUnregisteredBrand(props.name, appContext);
});
</script>

<template>
  <span
    v-if="name === 'j3w1' || custom || path || brandNode || fallbackGrid"
    :class="['j3-icon', { 'j3-icon-brand': brand, 'j3-icon--mark': name === 'j3w1' }]"
    data-j3-cmp="J3Icon"
    :data-j3-selectable="String(selectable)"
    :style="{ width: name === 'j3w1' ? undefined : size, height: size }"
    aria-hidden="true"
  >
    <img v-if="name === 'j3w1'" :src="markUrl" alt="" />
    <component v-else-if="custom" :is="custom" />
    <component v-else-if="brandNode" :is="() => brandNode" />
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="j3-icon-glyph"
      stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <path :d="path ?? paths.grid" />
    </svg>
  </span>
</template>
