<script setup lang="ts">
import { computed, getCurrentInstance, useId, watchEffect } from "vue";
import mark from "../icons/j3w1-mark.svg?raw";
import { useSelectable } from "../config";
import { useIcon } from "../primitives/interaction";
import { iconDefaults, type J3IconProps } from "../metadata/icon";
import { getAppBrandRenderer, getAppGlyphs, isKnownBrandName, warnNothingToDraw, warnUnregisteredBrand } from "../icons/brand-registry";
import paths from "../icons/paths.json";

export type { J3IconProps } from "../metadata/icon";

const props = withDefaults(defineProps<J3IconProps>(), iconDefaults);
const PR_LABELS: Record<string, string> = {
  "pr-draft": "Draft pull request",
  "pr-running": "Pull request checks running",
  "pr-failed": "Pull request checks failed",
  "pr-ready": "Pull request ready",
  "pr-merged": "Merged pull request",
  "pr-closed": "Closed pull request",
};
const prLabel = computed(() => Object.hasOwn(PR_LABELS, props.name) ? PR_LABELS[props.name] : undefined);
const appContext = getCurrentInstance()?.appContext;
const selectable = useSelectable("chrome", () => props.selectable);
const custom = useIcon(() => props.name);
const uid = useId();
const path = computed(() => Object.hasOwn(paths, props.name) ? paths[props.name as keyof typeof paths] : undefined);
const validSize = computed(() => (props.size && props.size > 0 && Number.isFinite(props.size) ? props.size : 0));
const size = computed(() => (validSize.value ? `${validSize.value}px` : undefined));
// Preserve the pinned SVG bytes without depending on a public asset URL.
const markUrl = computed(() => "data:image/svg+xml," + encodeURIComponent(mark));
const brandNode = computed(() => {
  if (props.name === "j3w1" || custom.value || path.value) return null;
  const renderer = getAppBrandRenderer(appContext);
  return renderer
    ? renderer(props.name, validSize.value || 14, Boolean(props.brand), `j3-icon-${props.name.toLowerCase().replace(/[^a-z0-9-]/g, "_") || "m"}-${uid}-`)
    : null;
});
const glyph = computed(() => props.name === "j3w1" || custom.value || path.value || brandNode.value ? null : getAppGlyphs(appContext)?.(props.name) ?? null);
const fallbackGrid = computed(() => {
  if (props.name === "j3w1" || custom.value || path.value || brandNode.value || glyph.value) return false;
  return isKnownBrandName(props.name);
});
watchEffect(() => {
  if (fallbackGrid.value) warnUnregisteredBrand(props.name, appContext);
  else if (props.name && props.name !== "j3w1" && !custom.value && !path.value && !brandNode.value && !glyph.value) warnNothingToDraw(props.name, appContext);
});
</script>

<template>
  <span
    v-if="name === 'j3w1' || custom || path || brandNode || glyph || fallbackGrid"
    :class="['j3-icon', prLabel && 'j3-icon--' + name, { 'j3-icon-brand': brand, 'j3-icon--mark': name === 'j3w1' }]"
    data-j3-cmp="J3Icon"
    :data-j3-selectable="String(selectable)"
    :style="{ width: name === 'j3w1' ? undefined : size, height: size }"
    :role="prLabel ? 'img' : undefined"
    :aria-label="prLabel"
    :aria-hidden="prLabel ? undefined : 'true'"
  >
    <img v-if="name === 'j3w1'" :src="markUrl" alt="" />
    <component v-else-if="custom" :is="custom" />
    <component v-else-if="brandNode" :is="() => brandNode" />
    <component v-else-if="glyph" :is="glyph" />
    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="j3-icon-glyph"
      stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <path :d="path ?? paths.grid" />
    </svg>
  </span>
</template>
